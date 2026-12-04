import { LOFI_TRACKS, type LofiTrackDef, type MusicState, type WeatherMode } from '@cafe3d/shared';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Built-in zero-dependency Web Audio Studio-Warm Jazz Rhodes Lofi & Rain Engine.
 * Features stereo tape echo, Rhodes bell-tine synthesis, felt-piano composed melody,
 * warm upright bass, and J Dilla laid-back groove — synchronized across all sailors via server time.
 */
class LofiAmbienceEngine {
  private ctx: AudioContext | null = null;
  private musicMasterGain: GainNode | null = null;
  private lofiBus: AudioNode | null = null;
  private echoSend: GainNode | null = null;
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    // Master warm analog low-pass + gentle low-shelf body
    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 170;
    lowShelf.gain.value = 2.6;

    const lofiFilter = ctx.createBiquadFilter();
    lofiFilter.type = 'lowpass';
    lofiFilter.frequency.value = 2950;
    lofiFilter.Q.value = 0.65;

    this.musicMasterGain = ctx.createGain();
    this.musicMasterGain.gain.value = this.isLofiActive() ? this.musicVolume * 0.62 : 0;

    lowShelf.connect(lofiFilter);
    lofiFilter.connect(this.musicMasterGain);
    this.musicMasterGain.connect(ctx.destination);
    this.lofiBus = lowShelf;

    // Lush Stereo Ping-Pong Tape Echo / Dreamy Café Space Send Bus
    const echoSend = ctx.createGain();
    echoSend.gain.value = 0.36;

    const delayL = ctx.createDelay(1.0);
    delayL.delayTime.value = 0.275;
    const delayR = ctx.createDelay(1.0);
    delayR.delayTime.value = 0.415;

    const dampL = ctx.createBiquadFilter();
    dampL.type = 'lowpass';
    dampL.frequency.value = 1700;
    const dampR = ctx.createBiquadFilter();
    dampR.type = 'lowpass';
    dampR.frequency.value = 1550;

    const fbL = ctx.createGain();
    fbL.gain.value = 0.32;
    const fbR = ctx.createGain();
    fbR.gain.value = 0.32;

    const panL = ctx.createStereoPanner();
    panL.pan.value = -0.58;
    const panR = ctx.createStereoPanner();
    panR.pan.value = 0.58;

    echoSend.connect(delayL);
    echoSend.connect(delayR);

    delayL.connect(dampL);
    dampL.connect(panL);
    panL.connect(this.musicMasterGain);
    dampL.connect(fbL);
    fbL.connect(delayR);

    delayR.connect(dampR);
    dampR.connect(panR);
    panR.connect(this.musicMasterGain);
    dampR.connect(fbR);
    fbR.connect(delayL);

    this.echoSend = echoSend;

    // Shared stereo pink/brown noise buffer for cozy rain & brush drums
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

    // Rain ambience chain (active ONLY in 'rain' mode)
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

    // Ultra-subtle warm vinyl warmth crackle
    const crackleLen = sampleRate * 4;
    const crackleBuf = ctx.createBuffer(1, crackleLen, sampleRate);
    const cData = crackleBuf.getChannelData(0);
    for (let i = 0; i < crackleLen; i++) {
      const r = Math.random();
      cData[i] = r > 0.9988 ? (Math.random() * 2 - 1) * 0.18 : (Math.random() * 2 - 1) * 0.004;
    }
    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = crackleBuf;
    crackleSrc.loop = true;
    const crackleHp = ctx.createBiquadFilter();
    crackleHp.type = 'bandpass';
    crackleHp.frequency.value = 3100;
    crackleHp.Q.value = 0.7;
    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 0.085;
    crackleSrc.connect(crackleHp);
    crackleHp.connect(crackleGain);
    crackleGain.connect(this.musicMasterGain);
    crackleSrc.start();
    this.crackleSource = crackleSrc;
  }

  private isLofiActive(): boolean {
    return this.musicState.source === 'lofi' && this.musicState.isPlaying;
  }

  updateState(music: MusicState, weather: WeatherMode, serverTimeOffsetMs: number) {
    const trackChanged =
      this.musicState.trackId !== music.trackId || this.musicState.source !== music.source;
    this.musicState = music;
    this.currentWeather = weather;
    this.serverTimeOffsetMs = serverTimeOffsetMs;
    if (trackChanged) {
      this.lastScheduledStep = -1;
    }

    if (this.ctx && this.musicMasterGain) {
      const target = this.isLofiActive() ? this.musicVolume * 0.62 : 0;
      this.musicMasterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
    this.applyWeatherGain();
  }

  setVolumes(musicVol: number, rainVol: number) {
    this.musicVolume = musicVol;
    this.rainVolume = rainVol;
    if (this.ctx && this.musicMasterGain) {
      const target = this.isLofiActive() ? this.musicVolume * 0.62 : 0;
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
        // Authentic cozy lo-fi swing on off-beat 8th notes
        const swingOffset = currentStep % 2 === 1 ? stepDurationSec * 0.16 : 0;
        const playAt = this.ctx.currentTime + 0.03 + swingOffset;
        this.playStep(track, currentStep, playAt, stepDurationSec);
      }
    }, 50);
  }

  private playStep(track: LofiTrackDef, globalStep: number, time: number, stepDur: number) {
    if (!this.ctx || !this.lofiBus) return;
    const stepInBar = globalStep % 8;
    const barIndex = Math.floor(globalStep / 8) % track.chords.length;
    const nextBarIndex = (barIndex + 1) % track.chords.length;

    // 1. Lush Fender Rhodes Jazz Chords (beat 1 rich strum + warm syncopated answer on & of 3)
    if (stepInBar === 0 || stepInBar === 5) {
      const chord = track.chords[barIndex];
      const dur = stepInBar === 0 ? stepDur * 5.6 : stepDur * 3.1;
      const vel = stepInBar === 0 ? 0.105 : 0.058;
      this.playRhodesChord(chord, time, dur, vel);
    }

    // 2. Warm Upright / Sub Bass with subtle walking pickup on turnaround bars
    if (stepInBar === 0 || stepInBar === 4) {
      const bassNote = track.bass[barIndex];
      const dur = stepInBar === 0 ? stepDur * 3.6 : stepDur * 2.5;
      this.playBassNote(bassNote, time, dur, stepInBar === 0 ? 0.23 : 0.14);
    } else if (stepInBar === 7 && barIndex % 2 === 1) {
      // Smooth chromatic/diatonic leading pickup into the next bar's root
      const nextBass = track.bass[nextBarIndex];
      const pickup = nextBass + (nextBass > track.bass[barIndex] ? -1 : 2);
      this.playBassNote(pickup, time, stepDur * 0.95, 0.13);
    }

    // 3. Laid-Back Velvet Lo-fi Kick (warm boom-bap pocket)
    if (stepInBar === 0 || stepInBar === 3 || (barIndex % 2 === 1 && stepInBar === 5)) {
      this.playKick(time, stepInBar === 0 ? 0.3 : 0.19);
    }

    // 4. Woody Rimshot + Soft Brush Snare (slightly behind the beat for J Dilla warmth!)
    if (stepInBar === 2 || stepInBar === 6) {
      this.playSnare(time + 0.011, stepInBar === 6 ? 0.12 : 0.1);
    }

    // 5. Soft Swung Shaker / Closed Hi-hat with humanized groove
    const hatAccent = stepInBar % 2 === 0 ? 0.036 : 0.018;
    this.playHat(time, hatAccent);

    // 6. Hand-Composed Expressive Felt-Piano / Rhodes Bell Melody (16-bar A+B motif!)
    if (track.melodyPattern && track.melodyPattern.length > 0) {
      const motifStep = globalStep % track.melodyPattern.length;
      const midi = track.melodyPattern[motifStep];
      if (midi !== null) {
        const isSectionB = motifStep >= 64;
        const vel = isSectionB ? 0.088 : 0.078;
        this.playMelodyBell(midi, time, stepDur * 2.6, vel);
      }
    }
  }

  private playRhodesChord(midiNotes: number[], time: number, dur: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus) return;
    const count = midiNotes.length;

    midiNotes.forEach((midi, idx) => {
      if (!this.ctx || !this.lofiBus) return;
      const startAt = time + idx * 0.022; // gentle silky roll
      const freq = midiToFreq(midi) * (1 + (idx - 2) * 0.00075); // subtle vintage tape detune

      // Fundamental warm body
      const fundOsc = this.ctx.createOscillator();
      fundOsc.type = idx === 0 ? 'triangle' : 'sine';
      fundOsc.frequency.setValueAtTime(freq, startAt);

      // Authentic Fender Rhodes glassy bell-tine overtone (2x harmonic decaying softly)
      const tineOsc = this.ctx.createOscillator();
      tineOsc.type = 'sine';
      tineOsc.frequency.setValueAtTime(freq * 2, startAt);

      const tineGain = this.ctx.createGain();
      tineGain.gain.setValueAtTime(0.0001, startAt);
      tineGain.gain.linearRampToValueAtTime(gainAmt * 0.28, startAt + 0.012);
      tineGain.gain.exponentialRampToValueAtTime(0.0005, startAt + 0.28);

      const noteGain = this.ctx.createGain();
      noteGain.gain.setValueAtTime(0.0001, startAt);
      noteGain.gain.linearRampToValueAtTime(gainAmt, startAt + 0.032);
      noteGain.gain.exponentialRampToValueAtTime(gainAmt * 0.45, startAt + dur * 0.45);
      noteGain.gain.exponentialRampToValueAtTime(0.0006, startAt + dur);

      const panner = this.ctx.createStereoPanner();
      panner.pan.value = count > 1 ? -0.36 + (idx / (count - 1)) * 0.72 : 0;

      fundOsc.connect(noteGain);
      tineOsc.connect(tineGain);
      tineGain.connect(panner);
      noteGain.connect(panner);

      panner.connect(this.lofiBus);
      if (this.echoSend) {
        panner.connect(this.echoSend);
      }

      fundOsc.start(startAt);
      tineOsc.start(startAt);
      fundOsc.stop(startAt + dur + 0.06);
      tineOsc.stop(startAt + 0.34);
    });
  }

  private playMelodyBell(midi: number, time: number, dur: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus) return;
    const freq = midiToFreq(midi);

    // Mellow felt-piano triangle voice
    const mainOsc = this.ctx.createOscillator();
    mainOsc.type = 'triangle';
    mainOsc.frequency.setValueAtTime(freq, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(950, time + dur * 0.85);

    const mainGain = this.ctx.createGain();
    mainGain.gain.setValueAtTime(0.0001, time);
    mainGain.gain.linearRampToValueAtTime(gainAmt, time + 0.018);
    mainGain.gain.exponentialRampToValueAtTime(0.0005, time + dur);

    // Delicate Rhodes/music-box bell shimmer harmonic
    const bellOsc = this.ctx.createOscillator();
    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(freq * 2, time);

    const bellGain = this.ctx.createGain();
    bellGain.gain.setValueAtTime(0.0001, time);
    bellGain.gain.linearRampToValueAtTime(gainAmt * 0.22, time + 0.01);
    bellGain.gain.exponentialRampToValueAtTime(0.0004, time + 0.38);

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.sin(midi * 0.7) * 0.28;

    mainOsc.connect(filter);
    filter.connect(mainGain);
    mainGain.connect(panner);

    bellOsc.connect(bellGain);
    bellGain.connect(panner);

    panner.connect(this.lofiBus);
    if (this.echoSend) {
      // Send melody generously into stereo tape echo so phrases float dreamily
      const melEcho = this.ctx.createGain();
      melEcho.gain.value = 1.45;
      panner.connect(melEcho);
      melEcho.connect(this.echoSend);
    }

    mainOsc.start(time);
    bellOsc.start(time);
    mainOsc.stop(time + dur + 0.06);
    bellOsc.stop(time + 0.42);
  }

  private playBassNote(midi: number, time: number, dur: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus) return;
    const freq = midiToFreq(midi);

    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(freq, time);

    const bodyOsc = this.ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(freq, time);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gainAmt, time + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    subOsc.connect(g);
    bodyOsc.connect(lp);
    lp.connect(g);
    g.connect(this.lofiBus);

    subOsc.start(time);
    bodyOsc.start(time);
    subOsc.stop(time + dur + 0.05);
    bodyOsc.stop(time + dur + 0.05);
  }

  private playKick(time: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.12);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainAmt, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.19);

    osc.connect(g);
    g.connect(this.lofiBus);
    osc.start(time);
    osc.stop(time + 0.21);
  }

  private playSnare(time: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus || !this.noiseBuffer) return;

    // Soft filtered brush noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1550;
    filter.Q.value = 0.85;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainAmt, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.lofiBus);
    src.start(time, Math.random() * 1.5, 0.16);

    // Subtle warm woody rimshot knock
    const rimOsc = this.ctx.createOscillator();
    rimOsc.type = 'triangle';
    rimOsc.frequency.setValueAtTime(220, time);
    rimOsc.frequency.exponentialRampToValueAtTime(135, time + 0.04);

    const rimGain = this.ctx.createGain();
    rimGain.gain.setValueAtTime(gainAmt * 0.45, time);
    rimGain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

    rimOsc.connect(rimGain);
    rimGain.connect(this.lofiBus);
    rimOsc.start(time);
    rimOsc.stop(time + 0.06);
  }

  private playHat(time: number, gainAmt: number) {
    if (!this.ctx || !this.lofiBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6200;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainAmt, time);
    g.gain.exponentialRampToValueAtTime(0.0008, time + 0.042);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.lofiBus);
    src.start(time, Math.random() * 1.5, 0.055);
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
