import type { VoiceSignalPayload } from '@cafe3d/shared';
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
  gain: GainNode | null;
  source: MediaStreamAudioSourceNode | null;
  hiddenAudio: HTMLAudioElement | null;
  pendingCandidates: RTCIceCandidateInit[];
  makingOffer: boolean;
}

/**
 * WebRTC P2P Mesh + Web Audio HRTF Spatial Voice Engine.
 * - Supports listen-only immediately upon entering the café.
 * - Attenuates remote voices naturally over 3D distance (close table = loud, far = whisper).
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

  async toggleMicrophone(): Promise<void> {
    const store = useCafeStore.getState();
    await lofiAmbienceEngine.unlockAndStart();

    // Currently unmuted -> mute mic
    if (!store.isMuted) {
      if (this.localStream) {
        this.localStream.getAudioTracks().forEach((t) => {
          t.enabled = false;
        });
      }
      store.setVoiceStatus({ isMuted: true, isSpeaking: false });
      sendVoiceState(true, false);
      return;
    }

    // Request microphone if not acquired yet
    if (!this.localStream) {
      if (!navigator.mediaDevices?.getUserMedia) {
        const msg = 'Trình duyệt không hỗ trợ micro (cần HTTPS hoặc localhost).';
        store.setVoiceStatus({ voiceError: msg });
        store.pushToast(msg);
        return;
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
        // Attach audio track to all existing peer connections & renegotiate
        for (const [peerId, peer] of this.peers.entries()) {
          const track = this.localStream.getAudioTracks()[0];
          const sender = peer.pc.getSenders().find((s) => s.track?.kind === 'audio');
          if (sender) {
            await sender.replaceTrack(track);
          } else {
            peer.pc.addTrack(track, this.localStream);
            await this.renegotiateOffer(peerId, peer);
          }
        }
      } catch {
        const msg = 'Không thể truy cập micro. Hãy cấp quyền mic trên trình duyệt nhé!';
        store.setVoiceStatus({ voiceError: msg, isMuted: true });
        store.pushToast(msg);
        return;
      }
    } else {
      this.localStream.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
    }

    store.setVoiceStatus({ isMuted: false, voiceError: null });
    sendVoiceState(false, false);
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
          sendVoiceState(true, false);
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
        sendVoiceState(false, speakingNow);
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
      gain: null,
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

    try {
      if (signal.type === 'offer' && signal.sdp) {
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
    entry.gain?.disconnect();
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
    const gain = ctx.createGain();
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 2.0;
    panner.maxDistance = 13.0;
    panner.rolloffFactor = 1.85;

    const pos = runtimeRefs.remoteLivePos[peerId] ?? [0, 1.3, 0];
    panner.positionX.value = pos[0];
    panner.positionY.value = pos[1] + 1.3;
    panner.positionZ.value = pos[2];

    const isPeerMuted = Boolean(useCafeStore.getState().mutedPeers[peerId]);
    gain.gain.value = isPeerMuted ? 0 : 1;

    source.connect(gain);
    gain.connect(panner);
    panner.connect(master);

    entry.hiddenAudio = hiddenAudio;
    entry.source = source;
    entry.gain = gain;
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

      const mutedPeers = useCafeStore.getState().mutedPeers;
      for (const [peerId, entry] of this.peers.entries()) {
        if (!entry.panner || !entry.gain) continue;
        const pos = runtimeRefs.remoteLivePos[peerId];
        if (pos) {
          entry.panner.positionX.setTargetAtTime(pos[0], now, 0.05);
          entry.panner.positionY.setTargetAtTime(pos[1] + 1.35, now, 0.05);
          entry.panner.positionZ.setTargetAtTime(pos[2], now, 0.05);

          // Hard-mute beyond 13.5m so distant tables stay completely peaceful
          const dist = Math.hypot(pos[0] - lx, pos[2] - lz);
          const targetGain = mutedPeers[peerId] ? 0 : dist > 13.5 ? 0 : 1;
          entry.gain.gain.setTargetAtTime(targetGain, now, 0.08);
        }
      }
    }, 55);
  }

  private closePeer(peerId: string) {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    entry.source?.disconnect();
    entry.gain?.disconnect();
    entry.panner?.disconnect();
    if (entry.hiddenAudio) {
      entry.hiddenAudio.srcObject = null;
    }
    entry.pc.close();
    this.peers.delete(peerId);
  }
}

export const spatialVoiceManager = new SpatialVoiceManager();
