import {
  SPATIAL_VOICE_MAX_DIST,
  SPATIAL_VOICE_REF_DIST,
  type VoiceSignalPayload,
} from '@cafe3d/shared';
import {
  registerVoiceHandlers,
  sendVoicePcm,
  sendVoiceSignal,
  sendVoiceState,
} from '../network/socketClient';
import { runtimeRefs } from '../store/runtimeRefs';
import { useCafeStore } from '../store/useCafeStore';
import { lofiAmbienceEngine } from './lofiAmbienceEngine';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

const RELAY_SAMPLE_RATE = 12000;
const RELAY_FRAME_SAMPLES = 960; // 80ms @ 12kHz (~24 KB/s speech clarity)
const P2P_FALLBACK_TIMEOUT_MS = 3200;

interface PeerAudioNode {
  pc: RTCPeerConnection;
  audioEl: HTMLAudioElement | null;
  relayGain: GainNode | null;
  nextRelayPlayTime: number;
  pendingCandidates: RTCIceCandidateInit[];
  makingOffer: boolean;
  useRelay: boolean;
  transport: 'connecting' | 'p2p' | 'relay';
  fallbackTimer: ReturnType<typeof setTimeout> | null;
}

/**
 * Mobile-Bulletproof Spatial Voice Engine:
 * 1. Primary path: Clean Unified-Plan WebRTC P2P with real DOM <audio> element playback
 *    (avoids iOS Safari createMediaStreamSource silence bugs & enables hardware AEC!).
 * 2. Automatic Fallback: Low-latency Socket.IO binary 12kHz PCM relay whenever 4G/5G
 *    carrier symmetric NAT or firewall blocks P2P ICE (kicks in automatically after ~3.2s!).
 * 3. Supports BOTH private 6m table spatial voice AND ship-wide Megaphone ("Loa toàn thuyền").
 */
class SpatialVoiceManager {
  private peers = new Map<string, PeerAudioNode>();
  private localStream: MediaStream | null = null;
  private masterGain: GainNode | null = null;
  private audioContainer: HTMLDivElement | null = null;
  private spatialLoopTimer: ReturnType<typeof setInterval> | null = null;
  private vadTimer: ReturnType<typeof setInterval> | null = null;
  private localSource: MediaStreamAudioSourceNode | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private relayProcessor: ScriptProcessorNode | null = null;
  private relaySilentSink: GainNode | null = null;
  private relayQueue: number[] = [];
  private lastVoiceActiveAt = 0;
  private lastSpokeState = false;
  private initialized = false;
  private unlockListenersBound = false;

  init() {
    if (this.initialized) return;
    this.initialized = true;

    registerVoiceHandlers({
      onSignal: (payload) => {
        void this.handleSignal(payload);
      },
      onPcm: (payload) => {
        this.handleIncomingPcm(payload);
      },
      onPeerJoined: (peerId) => {
        void this.connectToPeer(peerId);
      },
      onPeerLeft: (peerId) => {
        this.closePeer(peerId);
      },
    });

    this.bindMobileAudioUnlockListeners();
  }

  private bindMobileAudioUnlockListeners() {
    if (this.unlockListenersBound || typeof window === 'undefined') return;
    this.unlockListenersBound = true;

    const unlock = () => {
      const ctx = lofiAmbienceEngine.getAudioContext();
      if (ctx.state !== 'running') {
        void ctx.resume().catch(() => {});
      }
      for (const entry of this.peers.values()) {
        if (entry.audioEl && entry.audioEl.paused && entry.audioEl.srcObject) {
          void entry.audioEl.play().catch(() => {});
        }
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private ensureAudioContainer(): HTMLDivElement {
    if (!this.audioContainer) {
      const div = document.createElement('div');
      div.id = 'cafe3d-voice-audio-bin';
      div.style.position = 'fixed';
      div.style.width = '0';
      div.style.height = '0';
      div.style.overflow = 'hidden';
      div.style.pointerEvents = 'none';
      document.body.appendChild(div);
      this.audioContainer = div;
    }
    return this.audioContainer;
  }

  startForCurrentRoom() {
    this.init();
    this.ensureMasterGain();
    this.ensureAudioContainer();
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
    this.teardownLocalCaptureNodes();
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    this.lastSpokeState = false;
  }

  private teardownLocalCaptureNodes() {
    this.localSource?.disconnect();
    this.relayProcessor?.disconnect();
    this.relaySilentSink?.disconnect();
    this.localSource = null;
    this.localAnalyser = null;
    this.relayProcessor = null;
    this.relaySilentSink = null;
    this.relayQueue = [];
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
    if (this.masterGain) {
      const ctx = lofiAmbienceEngine.getAudioContext();
      this.masterGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.05);
    }
    // Also immediately refresh direct <audio> volumes
    this.refreshAllPeerVolumes();
  }

  /**
   * Acquires and enables the user's microphone track, attaching it cleanly
   * to all active WebRTC peer connections AND local relay/VAD nodes.
   */
  private async ensureLocalMicrophoneEnabled(): Promise<boolean> {
    const store = useCafeStore.getState();

    if (!this.localStream) {
      if (!navigator.mediaDevices?.getUserMedia) {
        const msg = 'Trình duyệt không hỗ trợ micro (cần mở qua link HTTPS).';
        store.setVoiceStatus({ voiceError: msg });
        store.pushToast(msg);
        return false;
      }

      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });
      } catch {
        // Fallback for older / strict mobile browsers that reject detailed audio constraints
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        } catch {
          const msg =
            'Không thể mở micro. Hãy bấm biểu tượng ổ khóa/AA trên thanh địa chỉ để cho phép Micro nhé!';
          store.setVoiceStatus({ voiceError: msg, isMuted: true, isBroadcasting: false });
          store.pushToast(msg);
          return false;
        }
      }

      this.localStream = stream;

      // Crucial on iOS Safari: re-resume AudioContext right after getUserMedia switches audio session!
      const ctx = lofiAmbienceEngine.getAudioContext();
      if (ctx.state !== 'running') {
        await ctx.resume().catch(() => {});
      }

      this.setupLocalCaptureAndVad(this.localStream);

      const track = this.localStream.getAudioTracks()[0];
      if (track) {
        for (const [peerId, peer] of this.peers.entries()) {
          await this.attachLocalTrackToPeer(peerId, peer, track);
        }
      }
    } else {
      this.localStream.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
      const ctx = lofiAmbienceEngine.getAudioContext();
      if (ctx.state !== 'running') {
        await ctx.resume().catch(() => {});
      }
    }

    return true;
  }

  private async attachLocalTrackToPeer(
    peerId: string,
    peer: PeerAudioNode,
    track: MediaStreamTrack
  ) {
    if (!this.localStream) return;
    try {
      const transceivers = peer.pc.getTransceivers();
      // Prefer the already-negotiated audio transceiver (non-null mid) to avoid Unified Plan duplicates!
      const audioTransceiver =
        transceivers.find(
          (t) =>
            t.mid !== null &&
            (t.receiver.track?.kind === 'audio' || t.sender.track?.kind === 'audio')
        ) ??
        transceivers.find(
          (t) => t.receiver.track?.kind === 'audio' || t.sender.track?.kind === 'audio'
        );

      if (audioTransceiver) {
        audioTransceiver.direction = 'sendrecv';
        await audioTransceiver.sender.replaceTrack(track);
      } else {
        peer.pc.addTrack(track, this.localStream);
      }
      await this.renegotiateOffer(peerId, peer);
    } catch {
      // Relay fallback will still carry audio if WebRTC renegotiation fails
    }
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
      this.relayQueue = [];
      store.setVoiceStatus({ isMuted: true, isSpeaking: false, isBroadcasting: false });
      sendVoiceState(true, false, false);
      return;
    }

    const ok = await this.ensureLocalMicrophoneEnabled();
    if (!ok) return;

    store.setVoiceStatus({ isMuted: false, isBroadcasting: false, voiceError: null });
    sendVoiceState(false, false, false);
    store.pushToast(`🎙️ Đã bật mic (nói theo bàn trong phạm vi ${SPATIAL_VOICE_MAX_DIST}m)`);
  }

  /**
   * Toggle Ship-Wide Megaphone ("Loa toàn thuyền").
   * - Turning ON automatically unmutes mic so 1 click speaks to the entire ship.
   * - Turning OFF keeps mic active in private 6m table voice mode.
   */
  async toggleBroadcast(): Promise<void> {
    const store = useCafeStore.getState();
    await lofiAmbienceEngine.unlockAndStart();

    if (!store.isMuted && store.isBroadcasting) {
      store.setVoiceStatus({ isBroadcasting: false });
      sendVoiceState(false, store.isSpeaking, false);
      store.pushToast(
        `🎙️ Đã tắt loa — chuyển về nói chuyện theo bàn (trong phạm vi ${SPATIAL_VOICE_MAX_DIST}m)`
      );
      return;
    }

    const ok = await this.ensureLocalMicrophoneEnabled();
    if (!ok) return;

    const latest = useCafeStore.getState();
    latest.setVoiceStatus({ isMuted: false, isBroadcasting: true, voiceError: null });
    sendVoiceState(false, latest.isSpeaking, true);
    latest.pushToast('📢 Đã bật Loa toàn thuyền — cả thuyền đều nghe rõ giọng bạn!');
  }

  /**
   * Sets up both responsive VAD (for green speaking ring/nametag) AND
   * lightweight 12kHz PCM encoder that streams ONLY to peers whose P2P ICE is blocked by 4G/5G NAT.
   */
  private setupLocalCaptureAndVad(stream: MediaStream) {
    this.teardownLocalCaptureNodes();

    const ctx = lofiAmbienceEngine.getAudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);

    // Lightweight PCM relay encoder (active ONLY when unmuted & at least 1 peer uses relay fallback!)
    const processor = ctx.createScriptProcessor(2048, 1, 1);
    const silentSink = ctx.createGain();
    silentSink.gain.value = 0;

    src.connect(processor);
    processor.connect(silentSink);
    silentSink.connect(ctx.destination);

    processor.onaudioprocess = (ev) => {
      const store = useCafeStore.getState();
      if (store.isMuted) {
        this.relayQueue.length = 0;
        return;
      }

      // Check if any remote peer needs WSS relay fallback
      const relayTargetIds: string[] = [];
      for (const [pid, entry] of this.peers.entries()) {
        if (entry.useRelay) {
          relayTargetIds.push(pid);
        }
      }
      if (relayTargetIds.length === 0) {
        this.relayQueue.length = 0;
        return;
      }

      const input = ev.inputBuffer.getChannelData(0);
      let sumSq = 0;
      for (let i = 0; i < input.length; i++) {
        sumSq += input[i] * input[i];
      }
      const rms = Math.sqrt(sumSq / input.length);
      const nowMs = Date.now();
      if (rms > 0.0045) {
        this.lastVoiceActiveAt = nowMs;
      }
      // Noise gate with 550ms smooth hangover tail so word endings never clip
      if (nowMs - this.lastVoiceActiveAt > 550) {
        this.relayQueue.length = 0;
        return;
      }

      // Downsample cleanly from ctx.sampleRate (44.1k/48k) -> 12kHz Int16
      const ratio = ctx.sampleRate / RELAY_SAMPLE_RATE;
      const outLen = Math.floor(input.length / ratio);
      for (let i = 0; i < outLen; i++) {
        const pos = i * ratio;
        const idx = Math.floor(pos);
        const frac = pos - idx;
        const s0 = input[idx] ?? 0;
        const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
        const sample = Math.max(-1, Math.min(1, s0 + (s1 - s0) * frac));
        this.relayQueue.push(sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767));
      }

      while (this.relayQueue.length >= RELAY_FRAME_SAMPLES) {
        const frame = new Int16Array(RELAY_FRAME_SAMPLES);
        for (let i = 0; i < RELAY_FRAME_SAMPLES; i++) {
          frame[i] = this.relayQueue[i];
        }
        this.relayQueue.splice(0, RELAY_FRAME_SAMPLES);
        sendVoicePcm({
          targetIds: relayTargetIds,
          sampleRate: RELAY_SAMPLE_RATE,
          pcm: frame.buffer,
        });
      }
    };

    this.localSource = src;
    this.localAnalyser = analyser;
    this.relayProcessor = processor;
    this.relaySilentSink = silentSink;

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
      const speakingNow = rms > 0.014;

      if (speakingNow !== this.lastSpokeState) {
        this.lastSpokeState = speakingNow;
        store.setVoiceStatus({ isSpeaking: speakingNow });
        sendVoiceState(false, speakingNow, store.isBroadcasting);
      }
    }, 85);
  }

  private setPeerTransport(peerId: string, entry: PeerAudioNode, mode: 'connecting' | 'p2p' | 'relay') {
    if (entry.transport === mode) return;
    entry.transport = mode;
    entry.useRelay = mode === 'relay';
    useCafeStore.getState().setPeerVoiceMode(peerId, mode);
  }

  private createPeerConnection(peerId: string, isInitiator: boolean): PeerAudioNode {
    const existing = this.peers.get(peerId);
    if (existing) return existing;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const entry: PeerAudioNode = {
      pc,
      audioEl: null,
      relayGain: null,
      nextRelayPlayTime: 0,
      pendingCandidates: [],
      makingOffer: false,
      useRelay: false,
      transport: 'connecting',
      fallbackTimer: null,
    };
    this.peers.set(peerId, entry);
    useCafeStore.getState().setPeerVoiceMode(peerId, 'connecting');

    // Only the initiator creates the initial audio transceiver to prevent Unified Plan duplicate m-lines!
    if (isInitiator) {
      if (this.localStream) {
        for (const track of this.localStream.getAudioTracks()) {
          pc.addTrack(track, this.localStream);
        }
      } else {
        pc.addTransceiver('audio', { direction: 'sendrecv' });
      }
    }

    // If P2P ICE doesn't connect within 3.2s (e.g. 4G/5G symmetric NAT), seamlessly activate WSS Relay
    // and retry an offer once if no remote description ever arrived!
    entry.fallbackTimer = setTimeout(() => {
      if (
        pc.iceConnectionState !== 'connected' &&
        pc.iceConnectionState !== 'completed'
      ) {
        this.setPeerTransport(peerId, entry, 'relay');
        if (!pc.remoteDescription && pc.signalingState === 'stable') {
          if (pc.getTransceivers().length === 0) {
            if (this.localStream) {
              for (const track of this.localStream.getAudioTracks()) {
                pc.addTrack(track, this.localStream);
              }
            } else {
              pc.addTransceiver('audio', { direction: 'sendrecv' });
            }
          }
          void this.renegotiateOffer(peerId, entry);
        }
      }
    }, P2P_FALLBACK_TIMEOUT_MS);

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
      this.attachRemoteAudioElement(peerId, entry, stream, e.track);
    };

    pc.oniceconnectionstatechange = () => {
      const st = pc.iceConnectionState;
      if (st === 'connected' || st === 'completed') {
        if (entry.fallbackTimer) {
          clearTimeout(entry.fallbackTimer);
          entry.fallbackTimer = null;
        }
        this.setPeerTransport(peerId, entry, 'p2p');
        if (entry.audioEl && entry.audioEl.paused && entry.audioEl.srcObject) {
          void entry.audioEl.play().catch(() => {});
        }
      } else if (st === 'failed' || st === 'disconnected') {
        // Immediately switch to WSS relay instead of silently dropping voice!
        this.setPeerTransport(peerId, entry, 'relay');
      }
    };

    return entry;
  }

  private async connectToPeer(peerId: string) {
    const myId = useCafeStore.getState().myId;
    if (!myId || peerId === myId) return;

    const isInitiator = myId < peerId;
    const entry = this.createPeerConnection(peerId, isInitiator);
    if (isInitiator) {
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
      // ignore transient renegotiation race
    } finally {
      entry.makingOffer = false;
    }
  }

  private async handleSignal(payload: VoiceSignalPayload & { fromId: string }) {
    const peerId = payload.fromId;
    const entry = this.createPeerConnection(peerId, false);
    const { signal } = payload;
    const myId = useCafeStore.getState().myId ?? '';
    const isPolite = myId > peerId;

    try {
      if (signal.type === 'offer' && signal.sdp) {
        const offerCollision =
          entry.makingOffer || entry.pc.signalingState !== 'stable';
        if (offerCollision) {
          if (!isPolite) {
            return;
          }
          await entry.pc.setLocalDescription({ type: 'rollback' });
        }
        await entry.pc.setRemoteDescription({ type: 'offer', sdp: signal.sdp });
        await this.flushCandidates(entry);

        // Ensure negotiated audio transceiver sends our mic track if mic is already enabled!
        const audioTransceiver = entry.pc
          .getTransceivers()
          .find((t) => t.receiver.track?.kind === 'audio' || t.sender.track?.kind === 'audio');
        if (audioTransceiver) {
          audioTransceiver.direction = 'sendrecv';
          const localTrack = this.localStream?.getAudioTracks()[0];
          if (localTrack && audioTransceiver.sender.track !== localTrack) {
            await audioTransceiver.sender.replaceTrack(localTrack);
          }
        }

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

  /**
   * Plays remote WebRTC audio via a real DOM <audio> element (with hardware AEC & zero iOS Safari silence bugs!).
   */
  private attachRemoteAudioElement(
    peerId: string,
    entry: PeerAudioNode,
    stream: MediaStream,
    track: MediaStreamTrack
  ) {
    const container = this.ensureAudioContainer();
    let audioEl = entry.audioEl;
    if (!audioEl) {
      audioEl = document.createElement('audio');
      audioEl.autoplay = true;
      audioEl.setAttribute('playsinline', 'true');
      audioEl.setAttribute('webkit-playsinline', 'true');
      container.appendChild(audioEl);
      entry.audioEl = audioEl;
    }

    audioEl.srcObject = stream;
    this.applyVolumeToPeer(peerId, entry);
    void audioEl.play().catch(() => {});

    // Crucial: when a muted peer later unmutes, RTP packets trigger track.onunmute -> ensure playback!
    track.onunmute = () => {
      if (entry.audioEl) {
        this.applyVolumeToPeer(peerId, entry);
        void entry.audioEl.play().catch(() => {});
      }
    };
  }

  /**
   * Decodes & plays incoming WSS binary 12kHz PCM voice frames cleanly when P2P WebRTC is blocked by 4G/5G NAT.
   */
  private handleIncomingPcm(payload: { fromId: string; sampleRate: number; pcm: ArrayBuffer }) {
    const { fromId, sampleRate, pcm } = payload;
    const entry = this.peers.get(fromId);
    if (!entry) return;

    // If WebRTC P2P is already connected & active, skip relay to avoid double audio!
    if (entry.transport === 'p2p') return;

    if (entry.transport !== 'relay') {
      this.setPeerTransport(fromId, entry, 'relay');
    }

    const ctx = lofiAmbienceEngine.getAudioContext();
    if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
      return;
    }

    const master = this.ensureMasterGain();
    if (!entry.relayGain) {
      entry.relayGain = ctx.createGain();
      entry.relayGain.gain.value = this.computePeerSpatialGain(fromId);
      entry.relayGain.connect(master);
    }

    // Safely view incoming ArrayBuffer or TypedArray from Socket.IO
    let int16: Int16Array;
    if (pcm instanceof ArrayBuffer) {
      int16 = new Int16Array(pcm);
    } else if (ArrayBuffer.isView(pcm)) {
      const view = pcm as ArrayBufferView;
      int16 = new Int16Array(view.buffer, view.byteOffset, Math.floor(view.byteLength / 2));
    } else {
      return;
    }
    if (int16.length === 0) return;

    const rate = sampleRate >= 8000 && sampleRate <= 48000 ? sampleRate : RELAY_SAMPLE_RATE;
    const audioBuf = ctx.createBuffer(1, int16.length, rate);
    const chan = audioBuf.getChannelData(0);
    for (let i = 0; i < int16.length; i++) {
      chan[i] = int16[i] / 32768;
    }

    const src = ctx.createBufferSource();
    src.buffer = audioBuf;
    src.connect(entry.relayGain);

    const now = ctx.currentTime;
    // Smart adaptive jitter buffer (keeps latency ~60ms without stutter or runaway lag)
    if (entry.nextRelayPlayTime < now + 0.015 || entry.nextRelayPlayTime > now + 0.35) {
      entry.nextRelayPlayTime = now + 0.06;
    }
    src.start(entry.nextRelayPlayTime);
    entry.nextRelayPlayTime += audioBuf.duration;
  }

  /**
   * Computes 0..1 gain for a remote peer based on mute state, Ship Megaphone broadcast, and 3D distance (6m table radius).
   */
  private computePeerSpatialGain(peerId: string): number {
    const { mutedPeers, players } = useCafeStore.getState();
    if (mutedPeers[peerId]) return 0;

    const peerPlayer = players[peerId];
    if (peerPlayer?.isBroadcasting && !peerPlayer.isMuted) {
      return 1;
    }

    const pos = runtimeRefs.remoteLivePos[peerId] ?? peerPlayer?.position;
    if (!pos) return 1;

    const [lx, , lz] = runtimeRefs.localPos;
    const dist = Math.hypot(pos[0] - lx, pos[2] - lz);
    if (dist <= SPATIAL_VOICE_REF_DIST) return 1;
    if (dist > SPATIAL_VOICE_MAX_DIST) return 0;

    // Smooth natural fade between 2.4m (same table) and 6.0m (private cutoff)
    const ratio = 1 - (dist - SPATIAL_VOICE_REF_DIST) / (SPATIAL_VOICE_MAX_DIST - SPATIAL_VOICE_REF_DIST);
    return Math.pow(Math.max(0, Math.min(1, ratio)), 1.45);
  }

  private applyVolumeToPeer(peerId: string, entry: PeerAudioNode) {
    const spatialGain = this.computePeerSpatialGain(peerId);
    const masterVol = useCafeStore.getState().volumes.voice;

    // 1. Apply to WebRTC <audio> element (works natively on iOS Safari, Android Chrome, Desktop!)
    if (entry.audioEl) {
      const targetVol = Math.max(0, Math.min(1, spatialGain * masterVol));
      entry.audioEl.muted = targetVol < 0.01;
      try {
        entry.audioEl.volume = targetVol;
      } catch {
        // iOS Safari treats .volume as read-only; .muted still cleanly cuts audio beyond 6m!
      }
    }

    // 2. Apply to WSS Relay GainNode (if fallback is active)
    if (entry.relayGain) {
      const ctx = lofiAmbienceEngine.getAudioContext();
      entry.relayGain.gain.setTargetAtTime(spatialGain, ctx.currentTime, 0.06);
    }
  }

  private refreshAllPeerVolumes() {
    for (const [peerId, entry] of this.peers.entries()) {
      this.applyVolumeToPeer(peerId, entry);
    }
  }

  private startSpatialUpdateLoop() {
    if (this.spatialLoopTimer) return;
    this.spatialLoopTimer = setInterval(() => {
      this.refreshAllPeerVolumes();
    }, 60);
  }

  private closePeer(peerId: string) {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    if (entry.fallbackTimer) {
      clearTimeout(entry.fallbackTimer);
    }
    entry.relayGain?.disconnect();
    if (entry.audioEl) {
      entry.audioEl.srcObject = null;
      entry.audioEl.remove();
    }
    entry.pc.close();
    this.peers.delete(peerId);
    useCafeStore.getState().setPeerVoiceMode(peerId, null);
  }
}

export const spatialVoiceManager = new SpatialVoiceManager();
