import { LOFI_TRACKS, type LofiTrackDef, type MusicState, type WeatherMode } from '@cafe3d/shared';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Built-in zero-dependency Web Audio Lofi & Cozy Rain Ambience Engine.
 * Synchronizes chords & beat bars across all players using server timestamps.
 */
class LofiAmbienceEngine {
  private ctx: AudioContext | null = null;
  private musicMasterGain: GainNode | null = null;
  private rainMasterGain: GainNode | null = null;
  private rainActiveGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private crackleSource: AudioBufferSourceNode | null = null;
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;

  private musicVolume = 0.45;
  private rainVolume = 0.5;
  private currentWeather: WeatherMode = 'sunset';
  private musicState: MusicState = {
    source: 'lofi',
    trackId: LOFI_TRACKS[0].id,
    isPlaying: true,
    startedAtServerMs: Date.now(),
  };
  private serverTimeOffsetMs = 0;
  private lastScheduledStep = -1;
  private unlocked = false;

  getAudioContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  async unlockAndStart() {
    const ctx = this.getAudioContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // ignore if blocked
      }
    }

    if (!this.unlocked) {
      this.unlocked = true;
      this.setupGraph(ctx);
      this.startScheduler();
    }

    this.applyWeatherGain();
  }

  private setupGraph(ctx: AudioContext) {
    // Master music chain with gentle warm low-pass for authentic lo-fi tone
    const lofiFilter = ctx.createBiquadFilter();
    lofiFilter.type = 'lowpass';
    lofiFilter.frequency.value = 2600;
    lofiFilter.Q.value = 0.7;

    this.musicMasterGain = ctx.createGain();
    this.musicMasterGain.gain.value = this.musicState.isPlaying ? this.musicVolume * 0.55 : 0;

    lofiFilter.connect(this.musicMasterGain);
    this.musicMasterGain.connect(ctx.destination);
    this.lofiBus = lofiFilter;

    // Shared noise buffer (3 seconds stereo pink/brown noise for rain & snare)
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;
    const buf = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
      }
    }
    this.noiseBuffer = buf;

    // Rain ambience chain
    this.rainMasterGain = ctx.createGain();
    this.rainMasterGain.gain.value = this.rainVolume * 0.65;

    this.rainActiveGain = ctx.createGain();
    this.rainActiveGain.gain.value = this.currentWeather === 'rain' ? 1 : 0;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.45;

    const rainWarm = ctx.createBiquadFilter();
    rainWarm.type = 'lowpass';
    rainWarm.frequency.value = 3400;

    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainWarm);
    rainWarm.connect(this.rainActiveGain);
    this.rainActiveGain.connect(this.rainMasterGain);
    this.rainMasterGain.connect(ctx.destination);
    rainSrc.start();
    this.rainSource = rainSrc;

    // Subtle vinyl crackle buffer
    const crackleLen = sampleRate * 4;
    const crackleBuf = ctx.createBuffer(1, crackleLen, sampleRate);
    const cData = crackleBuf.getChannelData(0);
    for (let i = 0; i < crackleLen; i++) {
      const r = Math.random();
      cData[i] = r > 0.9985 ? (Math.random() * 2 - 1) * 0.22 : (Math.random() * 2 - 1) * 0.006;
    }
    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = crackleBuf;
    crackleSrc.loop = true;
    const crackleHp = ctx.createBiquadFilter();
    crackleHp.type = 'highpass';
    crackleHp.frequency.value = 2400;
    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 0.14;
    crackleSrc.connect(crackleHp);
    crackleHp.connect(crackleGain);
    crackleGain.connect(this.musicMasterGain);
    crackleSrc.start();
    this.crackleSource = crackleSrc;
  }

  private lofiBus: AudioNode | null = null;

  private isLofiActive(): boolean {
    return this.musicState.source === 'lofi' && this.musicState.isPlaying;
  }

  updateState(music: MusicState, weather: WeatherMode, serverTimeOffsetMs: number) {
    const trackChanged = this.musicState.trackId !== music.trackId || this.musicState.source !== music.source;
    this.musicState = music;
    this.currentWeather = weather;
    this.serverTimeOffsetMs = serverTimeOffsetMs;
    if (trackChanged) {
      this.lastScheduledStep = -1;
    }

    if (this.ctx && this.musicMasterGain) {
      const target = this.isLofiActive() ? this.musicVolume * 0.55 : 0;
      this.musicMasterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
    this.applyWeatherGain();
  }

  setVolumes(musicVol: number, rainVol: number) {
    this.musicVolume = musicVol;
    this.rainVolume = rainVol;
    if (this.ctx && this.musicMasterGain) {
      const target = this.isLofiActive() ? this.musicVolume * 0.55 : 0;
      this.musicMasterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
    if (this.ctx && this.rainMasterGain) {
      this.rainMasterGain.gain.setTargetAtTime(this.rainVolume * 0.65, this.ctx.currentTime, 0.08);
    }
  }

  private applyWeatherGain() {
    if (!this.ctx || !this.rainActiveGain) return;
    const target = this.currentWeather === 'rain' ? 1 : 0;
    this.rainActiveGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.6);
  }

  private getCurrentTrack(): LofiTrackDef {
    return LOFI_TRACKS.find((t) => t.id === this.musicState.trackId) ?? LOFI_TRACKS[0];
  }

  private startScheduler() {
    if (this.schedulerTimer) return;
    this.schedulerTimer = setInterval(() => {
      if (!this.ctx || !this.lofiBus || !this.isLofiActive()) return;
      if (this.ctx.state !== 'running') return;

      const track = this.getCurrentTrack();
      // 8th-note steps (8 steps per 4/4 bar)
      const stepDurationSec = 60 / track.bpm / 2;
      const serverNowMs = Date.now() + this.serverTimeOffsetMs;
      const elapsedSec = Math.max(0, (serverNowMs - this.musicState.startedAtServerMs) / 1000);
      const currentStep = Math.floor(elapsedSec / stepDurationSec);

      if (currentStep !== this.lastScheduledStep) {
        this.lastScheduledStep = currentStep;
        const swingOffset = currentStep % 2 === 1 ? stepDurationSec * 0.14 : 0;
        const playAt = this.ctx.currentTime + 0.03 + swingOffset;
        this.playStep(track, currentStep, playAt, stepDurationSec);
      }
    }, 55);
  }

  private playStep(track: LofiTrackDef, globalStep: number, time: number, stepDur: number) {
    if (!this.ctx || !this.lofiBus) return;
    const stepInBar = globalStep % 8;
    const barIndex = Math.floor(globalStep / 8) % track.chords.length;

    // Warm Rhodes Chord on beat 1 (and gentle syncopated restrike on beat 4)
    if (stepInBar === 0 || stepInBar === 5) {
      const chord = track.chords[barIndex];
      const dur = stepInBar === 0 ? stepDur * 5.2 : stepDur * 2.8;
      const vel = stepInBar === 0 ? 0.11 : 0.06;
      this.playRhodesChord(chord, time, dur, vel);
    }

    // Mellow Sub Bass
    if (stepInBar === 0 || stepInBar === 6) {
      const bassNote = track.bass[barIndex];
      this.playBassNote(bassNote, time, stepDur * 2.4, stepInBar === 0 ? 0.22 : 0.14);
    }

    // Soft Lo-fi Kick (beat 1 and dotted beat 3)
    if (stepInBar === 0 || stepInBar === 3 || (barIndex % 2 === 1 && stepInBar === 5)) {
      this.playKick(time, stepInBar === 0 ? 0.32 : 0.22);
    }

    // Soft Brush Snare (beats 2 and 4 -> steps 2 and 6)
    if (stepInBar === 2 || stepInBar === 6) {
      this.playSnare(time, 0.13);
    }

    // Gentle Hi-hat on 8th notes
    this.playHat(time, stepInBar % 2 === 0 ? 0.045 : 0.025);

    // Deterministic cozy Rhodes melody bell (everyone hears the exact same tune!)
    const hash = (globalStep * 37 + barIndex * 13) % 11;
    if ((stepInBar === 1 || stepInBar === 4 || stepInBar === 7) && hash < 6) {
      const note = track.melodyScale[hash % track.melodyScale.length];
      this.playMelodyPluck(note, time, stepDur * 1.9, 0.065);
    }
  }

  private playRhodesChord(midiNotes: number[], time: number, dur: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus) return;
    midiNotes.forEach((midi, idx) => {
      if (!this.ctx || !this.lofiBus) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      // Slight cozy tape detune
      osc.frequency.setValueAtTime(midiToFreq(midi) * (1 + (idx - 2) * 0.0009), time);

      const startAt = time + idx * 0.018; // soft arpeggiated strum
      g.gain.setValueAtTime(0.0001, startAt);
      g.gain.linearRampToValueAtTime(gainAmt, startAt + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0008, startAt + dur);

      osc.connect(g);
      g.connect(this.lofiBus);
      osc.start(startAt);
      osc.stop(startAt + dur + 0.05);
    });
  }

  private playMelodyPluck(midi: number, time: number, dur: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gainAmt, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0006, time + dur);

    osc.connect(g);
    g.connect(this.lofiBus);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private playBassNote(midi: number, time: number, dur: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gainAmt, time + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(g);
    g.connect(this.lofiBus);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private playKick(time: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    g.gain.setValueAtTime(gainAmt, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    osc.connect(g);
    g.connect(this.lofiBus);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  private playSnare(time: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1650;
    filter.Q.value = 0.9;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainAmt, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.lofiBus);
    src.start(time, Math.random() * 1.5, 0.15);
  }

  private playHat(time: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5800;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainAmt, time);
    g.gain.exponentialRampToValueAtTime(0.0008, time + 0.045);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.lofiBus);
    src.start(time, Math.random() * 1.5, 0.06);
  }

  dispose() {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.rainSource?.stop();
    this.crackleSource?.stop();
  }
}

export const lofiAmbienceEngine = new LofiAmbienceEngine();
