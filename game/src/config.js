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
export const MAX_COMBO_MULTIPLIER = 8;

export const BOMB_START_COUNT = 1;
export const MAX_BOMBS = 3;

// Dash: a short burst of speed with a visible cooldown. Shift to dash.
export const DASH_DURATION_SECONDS = 0.18;
export const DASH_SPEED_MULTIPLIER = 2.6;
export const DASH_COOLDOWN_SECONDS = 2.2;
export const DASH_MIN_COOLDOWN_SECONDS = 1.1;

// The boss arrives on every fifth wave: a big ember with a health bar,
// radial bullet patterns and a second, angrier phase below half health.
export const BOSS_BASE_HEALTH = 70;
export const BOSS_HEALTH_PER_WAVE = 6;
export const BOSS_SCORE = 2000;
export const HERALD_SCORE = 4000;
export const BOSS_RADIUS = 46;
export const HERALD_RADIUS = 52;
export const ENEMY_BULLET_SPEED = 200;
export const ENEMY_BULLET_RADIUS = 6;

// Flying close without touching pays a risk bonus, once per enemy: the
// nearer the miss, the braver the warden — but only inside this margin.
export const GRAZE_DISTANCE = 16;
export const GRAZE_SCORE = 15;

// Points paid per enemy kind, before the combo multiplier is applied.
// An elite pays triple its kind's score on top of the multiplier.
export const ENEMY_SCORES = {
  ember: 50,
  dart: 80,
  orbiter: 120,
  splitter: 150,
  emberling: 20,
  weaver: 110,
  spitter: 140,
  charger: 160,
  bomber: 200,
  boss: BOSS_SCORE,
  herald: HERALD_SCORE,
};

// How fast each kind closes in, and how tough it is.
export const ENEMY_TUNING = {
  ember: { speed: 95, radius: 16, health: 1 },
  dart: { speed: 230, radius: 13, health: 1 },
  orbiter: { speed: 150, radius: 17, health: 2 },
  splitter: { speed: 80, radius: 24, health: 2 },
  emberling: { speed: 170, radius: 10, health: 1 },
  weaver: { speed: 135, radius: 15, health: 2 },
  spitter: { speed: 70, radius: 18, health: 2 },
  charger: { speed: 120, radius: 16, health: 2 },
  bomber: { speed: 60, radius: 20, health: 2 },
  boss: { speed: 55, radius: BOSS_RADIUS, health: BOSS_BASE_HEALTH },
  herald: { speed: 50, radius: HERALD_RADIUS, health: BOSS_BASE_HEALTH },
};

// The upgrade draft: after every cleared wave the warden picks one of
// three. Each upgrade stacks for the rest of the run.
export const UPGRADE_POOL = [
  { id: 'rapid', name: 'RAPID FIRE', desc: 'Fire rate +15%', max: 5 },
  { id: 'heavy', name: 'HEAVY SHOTS', desc: 'Bullet damage +1', max: 3 },
  { id: 'swift', name: 'SWIFT WINGS', desc: 'Move speed +10%', max: 5 },
  { id: 'heart', name: 'EXTRA HEART', desc: '+1 max life, heal 1', max: 2 },
  { id: 'magnet', name: 'MAGNET', desc: 'Power-ups fly to you', max: 3 },
  { id: 'dash', name: 'DASH COOLDOWN', desc: 'Dash recharges faster', max: 3 },
  { id: 'bombs', name: 'BOMB RACK', desc: '+1 max bomb, +1 now', max: 2 },
  { id: 'spread', name: 'WIDE SPREAD', desc: '+1 bullet per volley', max: 3 },
  { id: 'piercing', name: 'PIERCING SHOTS', desc: 'Bullets pass +1 foe', max: 2 },
  { id: 'homing', name: 'HOMING ROUNDS', desc: 'Bullets curve at embers', max: 2 },
  { id: 'orbital', name: 'ORBITAL BLADES', desc: '+1 blade circling you', max: 3 },
];

// Sixteen feats tracked across one run, shown on the title and game-over
// screens. Each has a check the world runs when its moment arrives.
export const FEAT_DEFS = [
  { id: 'first-graze', name: 'FIRST GRAZE', desc: 'Graze an ember' },
  { id: 'combo-10', name: 'COMBO x10', desc: 'Reach a 10 kill combo' },
  { id: 'boss-slayer', name: 'BOSS SLAYER', desc: 'Defeat the Ember Sovereign' },
  { id: 'wave-5', name: 'WAVE 5 SURVIVOR', desc: 'Reach wave 5' },
  { id: 'wave-10', name: 'WAVE 10 VETERAN', desc: 'Reach wave 10' },
  { id: 'flawless', name: 'FLAWLESS WAVE', desc: 'Clear a wave without a hit' },
  { id: 'century', name: 'CENTURY BURN', desc: 'Burn 100 embers in one run' },
  { id: 'dasher', name: 'DASH DANCER', desc: 'Dash 20 times in one run' },
  { id: 'sharpshooter', name: 'SHARPSHOOTER', desc: 'Score 10,000 in one run' },
  { id: 'bomb-squad', name: 'BOMB SQUAD', desc: 'Burn 8 foes with one bomb' },
  { id: 'grazer', name: 'GRAZE ARTIST', desc: 'Graze 25 times in one run' },
  { id: 'full-build', name: 'FULL BUILD', desc: 'Collect 5 upgrades' },
  { id: 'elite-hunter', name: 'ELITE HUNTER', desc: 'Slay 5 elite embers' },
  { id: 'herald-slayer', name: 'HERALD SLAYER', desc: 'Defeat the Storm Herald' },
  { id: 'surge-survivor', name: 'SURGE SURVIVOR', desc: 'Clear an Ember Surge wave' },
  { id: 'weapon-master', name: 'WEAPON MASTER', desc: 'Hold 3 weapon mods' },
];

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
  weaver: '#2affd5',
  spitter: '#a4ff4d',
  charger: '#ff3355',
  bomber: '#ff8c1a',
  boss: '#ffb400',
  herald: '#c96bff',
  enemyBullet: '#ff5ce1',
  powerSpread: '#39ff88',
  powerShield: '#4dc3ff',
  powerBomb: '#ffd23e',
  textMain: '#fff7e6',
  textDim: '#b9c2ff',
  hudBar: 'rgba(6, 8, 26, 0.72)',
  danger: '#ff3b30',
};
