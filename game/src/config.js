// Emberfall Arena — tuning constants and palette.
// One place holds every number a designer would tweak, so the rest of the
// code talks about intent (speed, radius, reward) instead of magic numbers.

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;

export const PLAYER_RADIUS = 18;
export const PLAYER_SPEED = 360;
export const PLAYER_LIVES = 3;
export const PLAYER_INVULN_SECONDS = 2.0;

export const BULLET_SPEED = 760;
export const BULLET_RADIUS = 5;
export const FIRE_INTERVAL = 0.12;
export const SPREAD_SHOT_SECONDS = 10;

export const WAVE_CLEAR_BONUS = 250;
export const COMBO_WINDOW_SECONDS = 2.5;
export const MAX_COMBO_MULTIPLIER = 5;

export const BOMB_START_COUNT = 1;
export const MAX_BOMBS = 3;

// Flying close without touching pays a risk bonus, once per enemy: the
// nearer the miss, the braver the warden — but only inside this margin.
export const GRAZE_DISTANCE = 16;
export const GRAZE_SCORE = 15;

// Points paid per enemy kind, before the combo multiplier is applied.
export const ENEMY_SCORES = {
  ember: 50,
  dart: 80,
  orbiter: 120,
  splitter: 150,
  emberling: 20,
};

// How fast each kind closes in, and how tough it is.
export const ENEMY_TUNING = {
  ember: { speed: 95, radius: 16, health: 1 },
  dart: { speed: 230, radius: 13, health: 1 },
  orbiter: { speed: 150, radius: 17, health: 2 },
  splitter: { speed: 80, radius: 24, health: 2 },
  emberling: { speed: 170, radius: 10, health: 1 },
};

export const PALETTE = {
  backgroundTop: '#0b1030',
  backgroundBottom: '#1a0b2e',
  arenaRing: '#ff7a1a',
  arenaRingDim: 'rgba(255, 122, 26, 0.25)',
  gridLine: 'rgba(120, 140, 255, 0.10)',
  playerBody: '#37e6ff',
  playerCore: '#eafcff',
  playerGlow: '#19b8d8',
  bullet: '#ffe45e',
  ember: '#ff5a2a',
  dart: '#ff2e88',
  orbiter: '#b46bff',
  splitter: '#ff9f1c',
  emberling: '#ff7a4d',
  powerSpread: '#39ff88',
  powerShield: '#4dc3ff',
  powerBomb: '#ffd23e',
  textMain: '#fff7e6',
  textDim: '#b9c2ff',
  hudBar: 'rgba(6, 8, 26, 0.72)',
  danger: '#ff3b30',
};
