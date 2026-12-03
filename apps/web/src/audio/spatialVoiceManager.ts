import {
  SPATIAL_VOICE_MAX_DIST,
  SPATIAL_VOICE_REF_DIST,
  type VoiceSignalPayload,
} from '@cafe3d/shared';
import { registerVoiceHandlers, sendVoiceSignal, sendVoiceState } from '../network/socketClient';
import { runtimeRefs } from '../store/runtimeRefs';
import { useCafeStore } from '../store/useCafeStore';
import { lofiAmbienceEngine } from './lofiAmbienceEngine';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

interface PeerAudioNode {
  pc: RTCPeerConnection;
  panner: PannerNode | null;
  spatialGain: GainNode | null;
  broadcastGain: GainNode | null;
  source: MediaStreamAudioSourceNode | null;
  hiddenAudio: HTMLAudioElement | null;
  pendingCandidates: RTCIceCandidateInit[];
  makingOffer: boolean;
}

/**
 * WebRTC P2P Mesh + Web Audio HRTF Spatial Voice Engine.
 * - Default mode: intimate table spatial voice (clear within ~2.4m, fades out smoothly and mutes beyond 6m).
 * - Ship Megaphone (Loa toàn thuyền): broadcasts cleanly to everyone on the ship regardless of distance.
 */
class SpatialVoiceManager {
  private peers = new Map<string, PeerAudioNode>();
  private localStream: MediaStream | null = null;
  private masterGain: GainNode | null = null;
  private spatialLoopTimer: ReturnType<typeof setInterval> | null = null;
  private vadTimer: ReturnType<typeof setInterval> | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private lastSpokeState = false;
  private initialized = false;

  init() {
    if (this.initialized) return;
    this.initialized = true;

    registerVoiceHandlers({
      onSignal: (payload) => {
        void this.handleSignal(payload);
      },
      onPeerJoined: (peerId) => {
        void this.connectToPeer(peerId);
      },
      onPeerLeft: (peerId) => {
        this.closePeer(peerId);
      },
    });
  }

  startForCurrentRoom() {
    this.init();
    this.ensureMasterGain();
    this.startSpatialUpdateLoop();

    const state = useCafeStore.getState();
    for (const pid of Object.keys(state.players)) {
      if (pid !== state.myId) {
        void this.connectToPeer(pid);
      }
    }
    state.setVoiceStatus({ voiceConnected: true, voiceError: null });
  }

  stopAll() {
    for (const peerId of Array.from(this.peers.keys())) {
      this.closePeer(peerId);
    }
    if (this.spatialLoopTimer) {
      clearInterval(this.spatialLoopTimer);
      this.spatialLoopTimer = null;
    }
    if (this.vadTimer) {
      clearInterval(this.vadTimer);
      this.vadTimer = null;
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    this.localAnalyser = null;
    this.lastSpokeState = false;
  }

  private ensureMasterGain(): GainNode {
    const ctx = lofiAmbienceEngine.getAudioContext();
    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = useCafeStore.getState().volumes.voice;
      this.masterGain.connect(ctx.destination);
    }
    return this.masterGain;
  }

  setMasterVoiceVolume(vol: number) {
    if (!this.masterGain) return;
    const ctx = lofiAmbienceEngine.getAudioContext();
    this.masterGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.05);
  }

  /**
   * Acquires and enables the user's microphone track, attaching it cleanly
   * to all active WebRTC peer connections. Returns true if mic is ready.
   */
  private async ensureLocalMicrophoneEnabled(): Promise<boolean> {
    const store = useCafeStore.getState();

    if (!this.localStream) {
      if (!navigator.mediaDevices?.getUserMedia) {
        const msg = 'Trình duyệt không hỗ trợ micro (cần HTTPS hoặc localhost).';
        store.setVoiceStatus({ voiceError: msg });
        store.pushToast(msg);
        return false;
      }
      try {
        this.localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });
        this.setupLocalVad(this.localStream);

        const track = this.localStream.getAudioTracks()[0];
        if (track) {
          for (const [peerId, peer] of this.peers.entries()) {
            const audioTransceiver = peer.pc
              .getTransceivers()
              .find(
                (t) =>
                  t.receiver.track?.kind === 'audio' || t.sender.track?.kind === 'audio'
              );
            if (audioTransceiver) {
              audioTransceiver.direction = 'sendrecv';
              await audioTransceiver.sender.replaceTrack(track);
              await this.renegotiateOffer(peerId, peer);
            } else {
              peer.pc.addTrack(track, this.localStream);
              await this.renegotiateOffer(peerId, peer);
            }
          }
        }
      } catch {
        const msg = 'Không thể truy cập micro. Hãy cấp quyền mic trên trình duyệt nhé!';
        store.setVoiceStatus({ voiceError: msg, isMuted: true, isBroadcasting: false });
        store.pushToast(msg);
        return false;
      }
    } else {
      this.localStream.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
    }

    return true;
  }

  async toggleMicrophone(): Promise<void> {
    const store = useCafeStore.getState();
    await lofiAmbienceEngine.unlockAndStart();

    // Currently unmuted -> mute mic (and safely reset megaphone broadcast)
    if (!store.isMuted) {
      if (this.localStream) {
        this.localStream.getAudioTracks().forEach((t) => {
          t.enabled = false;
        });
      }
      store.setVoiceStatus({ isMuted: true, isSpeaking: false, isBroadcasting: false });
      sendVoiceState(true, false, false);
      return;
    }

    const ok = await this.ensureLocalMicrophoneEnabled();
    if (!ok) return;

    store.setVoiceStatus({ isMuted: false, isBroadcasting: false, voiceError: null });
    sendVoiceState(false, false, false);
  }

  /**
   * Toggle Ship-Wide Megaphone ("Loa toàn thuyền").
   * - Turning ON automatically unmutes mic so 1 click speaks to the entire ship.
   * - Turning OFF keeps mic active in private 6m table voice mode.
   */
  async toggleBroadcast(): Promise<void> {
    const store = useCafeStore.getState();
    await lofiAmbienceEngine.unlockAndStart();

    // Currently broadcasting -> switch back to private 6m table spatial voice
    if (!store.isMuted && store.isBroadcasting) {
      store.setVoiceStatus({ isBroadcasting: false });
      sendVoiceState(false, store.isSpeaking, false);
      store.pushToast(
        `🎙️ Đã tắt loa — chuyển về nói chuyện theo bàn (trong phạm vi ${SPATIAL_VOICE_MAX_DIST}m)`
      );
      return;
    }

    // Turning ON megaphone -> ensure mic is active first
    const ok = await this.ensureLocalMicrophoneEnabled();
    if (!ok) return;

    const latest = useCafeStore.getState();
    latest.setVoiceStatus({ isMuted: false, isBroadcasting: true, voiceError: null });
    sendVoiceState(false, latest.isSpeaking, true);
    latest.pushToast('📢 Đã bật Loa toàn thuyền — cả thuyền đều nghe rõ giọng bạn!');
  }

  private setupLocalVad(stream: MediaStream) {
    const ctx = lofiAmbienceEngine.getAudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    this.localAnalyser = analyser;

    const data = new Uint8Array(analyser.frequencyBinCount);
    if (this.vadTimer) clearInterval(this.vadTimer);

    this.vadTimer = setInterval(() => {
      const store = useCafeStore.getState();
      if (store.isMuted || !this.localAnalyser) {
        if (this.lastSpokeState) {
          this.lastSpokeState = false;
          store.setVoiceStatus({ isSpeaking: false });
          sendVoiceState(true, false, false);
        }
        return;
      }

      this.localAnalyser.getByteTimeDomainData(data);
      let sumSq = 0;
      for (let i = 0; i < data.length; i++) {
        const norm = (data[i] - 128) / 128;
        sumSq += norm * norm;
      }
      const rms = Math.sqrt(sumSq / data.length);
      const speakingNow = rms > 0.025;

      if (speakingNow !== this.lastSpokeState) {
        this.lastSpokeState = speakingNow;
        store.setVoiceStatus({ isSpeaking: speakingNow });
        sendVoiceState(false, speakingNow, store.isBroadcasting);
      }
    }, 90);
  }

  private createPeerConnection(peerId: string): PeerAudioNode {
    const existing = this.peers.get(peerId);
    if (existing) return existing;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const entry: PeerAudioNode = {
      pc,
      panner: null,
      spatialGain: null,
      broadcastGain: null,
      source: null,
      hiddenAudio: null,
      pendingCandidates: [],
      makingOffer: false,
    };
    this.peers.set(peerId, entry);

    // Ensure audio transceiver exists even in listen-only mode
    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        pc.addTrack(track, this.localStream);
      }
    } else {
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        sendVoiceSignal({
          targetId: peerId,
          signal: {
            candidate: {
              candidate: e.candidate.candidate,
              sdpMid: e.candidate.sdpMid,
              sdpMLineIndex: e.candidate.sdpMLineIndex,
            },
          },
        });
      }
    };

    pc.ontrack = (e) => {
      const stream = e.streams[0] || new MediaStream([e.track]);
      this.attachRemoteSpatialAudio(peerId, entry, stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        this.closePeer(peerId);
      }
    };

    return entry;
  }

  private async connectToPeer(peerId: string) {
    const myId = useCafeStore.getState().myId;
    if (!myId || peerId === myId) return;

    const entry = this.createPeerConnection(peerId);
    // Deterministic initiator: smaller socket ID creates initial offer to avoid glare
    if (myId < peerId) {
      await this.renegotiateOffer(peerId, entry);
    }
  }

  private async renegotiateOffer(peerId: string, entry: PeerAudioNode) {
    if (entry.makingOffer) return;
    try {
      entry.makingOffer = true;
      const offer = await entry.pc.createOffer({ offerToReceiveAudio: true });
      await entry.pc.setLocalDescription(offer);
      sendVoiceSignal({
        targetId: peerId,
        signal: {
          type: 'offer',
          sdp: offer.sdp,
        },
      });
    } catch {
      // ignore transient renegotiation errors
    } finally {
      entry.makingOffer = false;
    }
  }

  private async handleSignal(payload: VoiceSignalPayload & { fromId: string }) {
    const peerId = payload.fromId;
    const entry = this.createPeerConnection(peerId);
    const { signal } = payload;
    const myId = useCafeStore.getState().myId ?? '';
    const isPolite = myId > peerId;

    try {
      if (signal.type === 'offer' && signal.sdp) {
        const offerCollision =
          entry.makingOffer || entry.pc.signalingState !== 'stable';
        if (offerCollision) {
          if (!isPolite) {
            return; // Impolite peer ignores colliding offer
          }
          await entry.pc.setLocalDescription({ type: 'rollback' });
        }
        await entry.pc.setRemoteDescription({ type: 'offer', sdp: signal.sdp });
        await this.flushCandidates(entry);
        const answer = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(answer);
        sendVoiceSignal({
          targetId: peerId,
          signal: {
            type: 'answer',
            sdp: answer.sdp,
          },
        });
      } else if (signal.type === 'answer' && signal.sdp) {
        if (entry.pc.signalingState === 'have-local-offer') {
          await entry.pc.setRemoteDescription({ type: 'answer', sdp: signal.sdp });
          await this.flushCandidates(entry);
        }
      } else if (signal.candidate) {
        if (entry.pc.remoteDescription) {
          await entry.pc.addIceCandidate(signal.candidate);
        } else {
          entry.pendingCandidates.push(signal.candidate);
        }
      }
    } catch {
      // ignore out-of-order signaling race
    }
  }

  private async flushCandidates(entry: PeerAudioNode) {
    while (entry.pendingCandidates.length > 0) {
      const c = entry.pendingCandidates.shift();
      if (c) {
        try {
          await entry.pc.addIceCandidate(c);
        } catch {
          // ignore
        }
      }
    }
  }

  private attachRemoteSpatialAudio(
    peerId: string,
    entry: PeerAudioNode,
    stream: MediaStream
  ) {
    const ctx = lofiAmbienceEngine.getAudioContext();
    const master = this.ensureMasterGain();

    // Clean up prior nodes if renegotiated
    entry.source?.disconnect();
    entry.spatialGain?.disconnect();
    entry.broadcastGain?.disconnect();
    entry.panner?.disconnect();
    if (entry.hiddenAudio) {
      entry.hiddenAudio.srcObject = null;
    }

    // Chromium workaround: keep a muted <audio> element attached so remote WebRTC stream decodes
    const hiddenAudio = document.createElement('audio');
    hiddenAudio.srcObject = stream;
    hiddenAudio.muted = true;
    hiddenAudio.setAttribute('playsinline', 'true');
    void hiddenAudio.play().catch(() => {});

    const source = ctx.createMediaStreamSource(stream);
    const spatialGain = ctx.createGain();
    const broadcastGain = ctx.createGain();
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = SPATIAL_VOICE_REF_DIST;
    panner.maxDistance = SPATIAL_VOICE_MAX_DIST;
    panner.rolloffFactor = 2.2;

    const pos = runtimeRefs.remoteLivePos[peerId] ?? [0, 1.3, 0];
    panner.positionX.value = pos[0];
    panner.positionY.value = pos[1] + 1.35;
    panner.positionZ.value = pos[2];

    const state = useCafeStore.getState();
    const isPeerMuted = Boolean(state.mutedPeers[peerId]);
    const isPeerBroadcast = Boolean(state.players[peerId]?.isBroadcasting);

    if (isPeerMuted) {
      spatialGain.gain.value = 0;
      broadcastGain.gain.value = 0;
    } else if (isPeerBroadcast) {
      spatialGain.gain.value = 0;
      broadcastGain.gain.value = 1;
    } else {
      const [lx, , lz] = runtimeRefs.localPos;
      const dist = Math.hypot(pos[0] - lx, pos[2] - lz);
      spatialGain.gain.value = dist > SPATIAL_VOICE_MAX_DIST ? 0 : 1;
      broadcastGain.gain.value = 0;
    }

    // Dual-path routing: intimate 3D table spatial path + ship-wide broadcast path
    source.connect(spatialGain);
    spatialGain.connect(panner);
    panner.connect(master);

    source.connect(broadcastGain);
    broadcastGain.connect(master);

    entry.hiddenAudio = hiddenAudio;
    entry.source = source;
    entry.spatialGain = spatialGain;
    entry.broadcastGain = broadcastGain;
    entry.panner = panner;
  }

  private startSpatialUpdateLoop() {
    if (this.spatialLoopTimer) return;
    this.spatialLoopTimer = setInterval(() => {
      const ctx = lofiAmbienceEngine.getAudioContext();
      if (ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const listener = ctx.listener;
      const [lx, ly, lz] = runtimeRefs.localPos;
      const [fx, fy, fz] = runtimeRefs.cameraForward;

      if (listener.positionX) {
        listener.positionX.setTargetAtTime(lx, now, 0.04);
        listener.positionY.setTargetAtTime(ly + 1.35, now, 0.04);
        listener.positionZ.setTargetAtTime(lz, now, 0.04);
        listener.forwardX.setTargetAtTime(fx, now, 0.04);
        listener.forwardY.setTargetAtTime(fy, now, 0.04);
        listener.forwardZ.setTargetAtTime(fz, now, 0.04);
        listener.upX.setTargetAtTime(0, now, 0.04);
        listener.upY.setTargetAtTime(1, now, 0.04);
        listener.upZ.setTargetAtTime(0, now, 0.04);
      }

      const { mutedPeers, players } = useCafeStore.getState();
      for (const [peerId, entry] of this.peers.entries()) {
        if (!entry.panner || !entry.spatialGain || !entry.broadcastGain) continue;
        const pos = runtimeRefs.remoteLivePos[peerId];
        if (pos) {
          entry.panner.positionX.setTargetAtTime(pos[0], now, 0.05);
          entry.panner.positionY.setTargetAtTime(pos[1] + 1.35, now, 0.05);
          entry.panner.positionZ.setTargetAtTime(pos[2], now, 0.05);

          const isPeerMuted = Boolean(mutedPeers[peerId]);
          const isPeerBroadcast = Boolean(players[peerId]?.isBroadcasting);

          if (isPeerMuted) {
            entry.spatialGain.gain.setTargetAtTime(0, now, 0.06);
            entry.broadcastGain.gain.setTargetAtTime(0, now, 0.06);
          } else if (isPeerBroadcast) {
            // Ship-wide Megaphone: full clarity everywhere on the wooden ship!
            entry.spatialGain.gain.setTargetAtTime(0, now, 0.06);
            entry.broadcastGain.gain.setTargetAtTime(1, now, 0.06);
          } else {
            // Private table spatial bubble: hard-mute beyond 6.0m
            const dist = Math.hypot(pos[0] - lx, pos[2] - lz);
            const targetSpatial = dist > SPATIAL_VOICE_MAX_DIST ? 0 : 1;
            entry.spatialGain.gain.setTargetAtTime(targetSpatial, now, 0.08);
            entry.broadcastGain.gain.setTargetAtTime(0, now, 0.06);
          }
        }
      }
    }, 55);
  }

  private closePeer(peerId: string) {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    entry.source?.disconnect();
    entry.spatialGain?.disconnect();
    entry.broadcastGain?.disconnect();
    entry.panner?.disconnect();
    if (entry.hiddenAudio) {
      entry.hiddenAudio.srcObject = null;
    }
    entry.pc.close();
    this.peers.delete(peerId);
  }
}

export const spatialVoiceManager = new SpatialVoiceManager();
