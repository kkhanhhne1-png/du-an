class SoundEngine {
  private ctx: AudioContext | null = null;
  private filter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  public muted = false;
  private unlocked = false;
  private sanityRatio = 1;

  private buildHallwayImpulse(ctx: AudioContext): AudioBuffer {
    const duration = 0.75;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.8);
        data[i] = (Math.random() * 2 - 1) * decay * 0.45;
      }
    }
    return impulse;
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 18000;
      filter.Q.value = 0.8;

      const master = ctx.createGain();
      master.gain.value = 1;

      const convolver = ctx.createConvolver();
      convolver.buffer = this.buildHallwayImpulse(ctx);
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.16;

      filter.connect(master);
      filter.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(master);
      master.connect(ctx.destination);

      this.filter = filter;
      this.reverbSend = wetGain;
      this.masterGain = master;
      this.applySanityAudio(this.sanityRatio);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSanityRatio(ratio: number) {
    this.sanityRatio = Math.max(0, Math.min(1, ratio));
    this.applySanityAudio(this.sanityRatio);
  }

  private applySanityAudio(ratio: number) {
    if (!this.ctx || !this.filter || !this.reverbSend) return;
    const now = this.ctx.currentTime;
    // As INT drops below 100%, cutoff lowers from 18kHz down to ~650Hz and hallway reverb intensifies
    const cutoff = 650 + Math.pow(ratio, 1.4) * 17350;
    const wet = 0.12 + (1 - ratio) * 0.34;
    this.filter.frequency.setTargetAtTime(cutoff, now, 0.08);
    this.reverbSend.gain.setTargetAtTime(wet, now, 0.08);
  }

  public unlock() {
    this.unlocked = true;
    this.ensureCtx();
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    pitchJitter = 0.08,
  ) {
    if (!this.unlocked) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const jitter = 1 + (Math.random() * 2 - 1) * pitchJitter;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq * jitter), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq * jitter), now + duration);

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.filter ?? this.masterGain ?? ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playHit(heavy = false) {
    if (heavy) {
      this.tone(240, 65, 0.14, 'sawtooth', 0.12);
    } else {
      this.tone(360, 140, 0.08, 'triangle', 0.07);
    }
  }

  public playCrit() {
    this.tone(520, 980, 0.12, 'square', 0.1);
    setTimeout(() => this.tone(760, 1180, 0.14, 'triangle', 0.09), 40);
  }

  public playDash() {
    this.tone(440, 180, 0.11, 'sine', 0.07);
  }

  public playSkill(type: 'fan' | 'mirror' | 'pen' | 'wall' | 'slam' | 'compass' | 'board' | 'timestop' | 'pet') {
    switch (type) {
      case 'fan':
        this.tone(480, 720, 0.15, 'sine', 0.08);
        break;
      case 'mirror':
        this.tone(660, 1120, 0.2, 'sine', 0.09, 0.02);
        break;
      case 'pen':
        this.tone(320, 640, 0.16, 'triangle', 0.09);
        break;
      case 'wall':
        this.tone(180, 90, 0.22, 'sawtooth', 0.11);
        break;
      case 'slam':
        this.tone(150, 55, 0.25, 'square', 0.12);
        break;
      case 'compass':
        this.tone(390, 580, 0.16, 'triangle', 0.08);
        break;
      case 'board':
        this.tone(280, 540, 0.18, 'sawtooth', 0.09);
        break;
      case 'timestop':
        this.tone(620, 85, 0.45, 'sine', 0.14, 0);
        break;
      case 'pet':
        this.tone(540, 810, 0.14, 'triangle', 0.08);
        break;
    }
  }

  public playHurt() {
    this.tone(190, 80, 0.18, 'sawtooth', 0.11);
  }

  public playWarning() {
    this.tone(560, 760, 0.16, 'square', 0.06, 0);
  }

  public playMathSuccess() {
    this.tone(523, 659, 0.12, 'sine', 0.1, 0);
    setTimeout(() => this.tone(659, 784, 0.18, 'sine', 0.1, 0), 90);
  }

  public playMathResult(success: boolean) {
    if (success) this.playMathSuccess();
    else this.playHurt();
  }

  public playHeal() {
    this.tone(440, 660, 0.16, 'sine', 0.08, 0.02);
  }

  public playTimeStop() {
    this.playSkill('timestop');
  }

  public playPet() {
    this.playSkill('pet');
  }

  public playVictory() {
    this.tone(523, 523, 0.14, 'triangle', 0.1, 0);
    setTimeout(() => this.tone(659, 659, 0.14, 'triangle', 0.1, 0), 120);
    setTimeout(() => this.tone(784, 1046, 0.3, 'triangle', 0.12, 0), 240);
  }

  public playDefeat() {
    this.tone(330, 260, 0.2, 'sawtooth', 0.1, 0);
    setTimeout(() => this.tone(240, 120, 0.35, 'sawtooth', 0.11, 0), 180);
  }

  public playGameOver() {
    this.playDefeat();
  }
}

export const soundEngine = new SoundEngine();
