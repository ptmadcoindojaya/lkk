class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private bgmEnabled = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  // Classic upbeat 8-bit RPG town/adventure melody (Hz)
  private readonly melody = [
    392, 440, 493.88, 587.33, 523.25, 493.88, 440, 392,
    329.63, 392, 440, 523.25, 493.88, 440, 392, 0
  ];

  private ensureContext(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (enabled) {
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  public unlock(): void {
    this.ensureContext();
    if (this.bgmEnabled && this.bgmTimer === null) {
      this.startBgmLoop();
    }
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null) return;
    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || document.hidden) return;
      const freq = this.melody[this.bgmStep % this.melody.length];
      this.bgmStep++;
      if (freq > 0) {
        this.playRaw(freq, 'triangle', 0.18, 0.025, null);
      }
    }, 270);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playRaw(
    freq: number,
    type: OscillatorType,
    duration: number,
    vol: number,
    slideTo: number | null
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  public playTone(
    freq: number,
    type: OscillatorType = 'square',
    duration = 0.1,
    vol = 0.06,
    slideTo: number | null = null
  ): void {
    if (!this.sfxEnabled) return;
    this.playRaw(freq, type, duration, vol, slideTo);
  }

  public playLevelUp(): void {
    this.playTone(523, 'square', 0.1, 0.07);
    window.setTimeout(() => this.playTone(659, 'square', 0.1, 0.07), 90);
    window.setTimeout(() => this.playTone(784, 'square', 0.22, 0.08), 180);
  }

  public playInnRest(): void {
    this.playTone(440, 'sine', 0.14, 0.06);
    window.setTimeout(() => this.playTone(554, 'sine', 0.14, 0.06), 140);
    window.setTimeout(() => this.playTone(659, 'sine', 0.24, 0.07), 280);
  }

  public playBossDefeat(): void {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, 'square', 0.16, 0.08), idx * 100);
    });
  }
}

export const audio = new RetroAudioEngine();
