// Emberfall Arena — tiny WebAudio synth, no sound files.
// Every effect is one oscillator swept through a filter, created lazily on
// the first real gesture so the game never tries to play before it may.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.context.destination);
    } catch (_err) {
      this.context = null;
    }
  }

  tone(startFreq, endFreq, seconds, kind, volume) {
    if (!this.context || !this.master || this.muted) return;
    try {
      const now = this.context.currentTime;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = kind;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + seconds);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch (_err) {
      // Sound is garnish: a failed blip must never break the game loop.
    }
  }

  shoot() {
    this.tone(920, 320, 0.09, 'square', 0.35);
  }

  enemyHit() {
    this.tone(300, 140, 0.08, 'triangle', 0.4);
  }

  explosion() {
    this.tone(420, 55, 0.32, 'sawtooth', 0.7);
    this.tone(180, 40, 0.4, 'triangle', 0.5);
  }

  powerUp() {
    this.tone(520, 1040, 0.16, 'sine', 0.55);
  }

  waveStart() {
    this.tone(220, 660, 0.25, 'triangle', 0.5);
  }

  playerHurt() {
    this.tone(260, 60, 0.35, 'sawtooth', 0.8);
  }

  bomb() {
    this.tone(120, 28, 0.6, 'sawtooth', 0.9);
  }

  gameOver() {
    this.tone(392, 392, 0.22, 'triangle', 0.5);
    setTimeout(() => this.tone(311, 311, 0.22, 'triangle', 0.5), 220);
    setTimeout(() => this.tone(233, 110, 0.5, 'triangle', 0.55), 440);
  }
}
