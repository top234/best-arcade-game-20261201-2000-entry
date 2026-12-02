// Emberfall Arena — tiny WebAudio synth, no sound files.
// Every effect is one oscillator swept through a filter, created lazily on
// the first real gesture so the game never tries to play before it may.
// The music is a step-sequenced loop over four chords — a bass pulse on
// the even steps and a bright arpeggio walking the chord tones —
// scheduled a little ahead of the clock so it never drifts or stutters.

const MUSIC_TEMPO_BPM = 116;
const MUSIC_CHORDS = [
  { root: 110.0, tones: [1, 1.1892, 1.4983, 2] }, // A minor
  { root: 87.31, tones: [1, 1.2599, 1.4983, 2] }, // F major
  { root: 130.81, tones: [1, 1.2599, 1.4983, 2] }, // C major
  { root: 98.0, tones: [1, 1.2599, 1.4983, 2] }, // G major
];
const MUSIC_ARP_PATTERN = [0, 1, 2, 3, 2, 1, 2, 3];

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicNextTime = 0;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      this.startMusic();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.context.destination);
      this.startMusic();
    } catch (_err) {
      this.context = null;
    }
  }

  startMusic() {
    if (!this.context || this.musicTimer) return;
    this.musicStep = 0;
    this.musicNextTime = this.context.currentTime + 0.06;
    this.musicTimer = setInterval(() => this.scheduleMusic(), 90);
  }

  scheduleMusic() {
    if (!this.context) return;
    const stepSeconds = 60 / MUSIC_TEMPO_BPM / 2; // eighth notes
    while (this.musicNextTime < this.context.currentTime + 0.2) {
      this.playMusicStep(this.musicStep, this.musicNextTime, stepSeconds);
      this.musicStep++;
      this.musicNextTime += stepSeconds;
    }
  }

  playMusicStep(step, when, stepSeconds) {
    if (this.muted || !this.master) return;
    const chord = MUSIC_CHORDS[Math.floor(step / 8) % MUSIC_CHORDS.length];
    const inChord = step % 8;
    if (inChord % 2 === 0) {
      this.musicNote(chord.root, when, stepSeconds * 1.8, 'triangle', 0.5);
    }
    if (inChord === 7) {
      this.musicNote(chord.root * 1.5, when, stepSeconds * 0.9, 'triangle', 0.3);
    }
    const arpTone = chord.tones[MUSIC_ARP_PATTERN[inChord]];
    this.musicNote(chord.root * 2 * arpTone, when, stepSeconds * 0.9, 'square', 0.1);
  }

  musicNote(freq, when, seconds, kind, volume) {
    if (!this.context || !this.master) return;
    try {
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = kind;
      osc.frequency.setValueAtTime(freq, when);
      gain.gain.setValueAtTime(volume, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + seconds);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(when);
      osc.stop(when + seconds + 0.02);
    } catch (_err) {
      // Music is garnish too: it must never break the game loop.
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

  dash() {
    this.tone(700, 1400, 0.12, 'sine', 0.4);
  }

  bossRoar() {
    this.tone(90, 45, 0.7, 'sawtooth', 0.8);
    this.tone(180, 90, 0.5, 'square', 0.4);
  }

  gameOver() {
    this.tone(392, 392, 0.22, 'triangle', 0.5);
    setTimeout(() => this.tone(311, 311, 0.22, 'triangle', 0.5), 220);
    setTimeout(() => this.tone(233, 110, 0.5, 'triangle', 0.55), 440);
  }
}
