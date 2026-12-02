// Emberfall Arena — the simulation: waves, enemies, bullets, power-ups,
// particles, combo scoring and lives. Rendering never touches these rules;
// it only draws whatever this file leaves in the world.

import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  PLAYER_LIVES,
  PLAYER_INVULN_SECONDS,
  BULLET_SPEED,
  BULLET_RADIUS,
  FIRE_INTERVAL,
  SPREAD_SHOT_SECONDS,
  WAVE_CLEAR_BONUS,
  COMBO_WINDOW_SECONDS,
  MAX_COMBO_MULTIPLIER,
  BOMB_START_COUNT,
  MAX_BOMBS,
  ENEMY_SCORES,
  ENEMY_TUNING,
  GRAZE_DISTANCE,
  GRAZE_SCORE,
  DASH_DURATION_SECONDS,
  DASH_SPEED_MULTIPLIER,
  DASH_COOLDOWN_SECONDS,
  DASH_MIN_COOLDOWN_SECONDS,
  BOSS_BASE_HEALTH,
  BOSS_HEALTH_PER_WAVE,
  ENEMY_BULLET_SPEED,
  ENEMY_BULLET_RADIUS,
  UPGRADE_POOL,
  FEAT_DEFS,
} from './config.js';
import { makeSeededRandom, randomRange, randomPick, randomChance, randomAngle } from './random.js';
import { isBossWave, isSurgeWave, bossKindForWave, waveBanner, surgeRosterMultiplier, surgeSpawnInterval } from './events.js';
import { rollElite, applyElite, ELITE_SCORE_MULTIPLIER } from './elites.js';
import { fireHeraldSpiral, fireHeraldBurst } from './bosses.js';
import { weaponModCount, bulletPierce, bulletHomes, updateOrbitals, orbitalBladePositions, steerHomingBullet } from './weapons.js';

export function createWorld(seed) {
  const rng = makeSeededRandom(seed || 1);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: rng() * ARENA_WIDTH,
      y: rng() * ARENA_HEIGHT,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
    });
  }
  return {
    seed: seed || 1,
    rng,
    stars,
    mode: 'title', // title | playing | paused | over | upgrade
    time: 0,
    score: 0,
    bestScore: 0,
    bestFeats: 0,
    wave: 0,
    lives: PLAYER_LIVES,
    maxLives: PLAYER_LIVES,
    bombs: BOMB_START_COUNT,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    kills: 0,
    grazes: 0,
    shotsFired: 0,
    dashes: 0,
    bossKills: 0,
    heraldKills: 0,
    elitesSlain: 0,
    deathCause: '',
    maxCombo: 0,
    hitsThisWave: 0,
    upgrades: {},
    upgradeCount: 0,
    feats: [],
    draftChoices: [],
    pendingWave: 0,
    player: {
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT / 2,
      angle: -Math.PI / 2,
      fireTimer: 0,
      spreadTimer: 0,
      shield: false,
      invulnTimer: 0,
      thrust: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashX: 0,
      dashY: 0,
    },
    bullets: [],
    enemyBullets: [],
    enemies: [],
    orbitals: [],
    particles: [],
    powerups: [],
    floaters: [],
    spawnQueue: [],
    spawnTimer: 0,
    betweenTimer: 0,
    shake: 0,
    flash: 0,
    message: '',
    messageTimer: 0,
  };
}

// Unlock a feat once per run, with a floater so the player sees it land.
export function unlockFeat(world, featId) {
  if (world.feats.includes(featId)) return false;
  world.feats.push(featId);
  const def = FEAT_DEFS.find((f) => f.id === featId);
  if (def) {
    addFloater(world, ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 110, 'FEAT: ' + def.name, '#ffb400');
  }
  return true;
}

export function featName(featId) {
  const def = FEAT_DEFS.find((f) => f.id === featId);
  return def ? def.name : featId;
}

export function startRun(world) {
  world.mode = 'playing';
  world.time = 0;
  world.score = 0;
  world.wave = 0;
  world.lives = PLAYER_LIVES;
  world.maxLives = PLAYER_LIVES;
  world.bombs = BOMB_START_COUNT;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.kills = 0;
  world.grazes = 0;
  world.shotsFired = 0;
  world.dashes = 0;
  world.bossKills = 0;
  world.heraldKills = 0;
  world.elitesSlain = 0;
  world.deathCause = '';
  world.maxCombo = 0;
  world.hitsThisWave = 0;
  world.upgrades = {};
  world.upgradeCount = 0;
  world.feats = [];
  world.draftChoices = [];
  world.pendingWave = 0;
  world.player.x = ARENA_WIDTH / 2;
  world.player.y = ARENA_HEIGHT / 2;
  world.player.angle = -Math.PI / 2;
  world.player.fireTimer = 0;
  world.player.spreadTimer = 0;
  world.player.shield = false;
  world.player.invulnTimer = 0;
  world.player.dashTimer = 0;
  world.player.dashCooldown = 0;
  world.player.dashX = 0;
  world.player.dashY = 0;
  world.bullets = [];
  world.enemyBullets = [];
  world.enemies = [];
  world.orbitals = [];
  world.particles = [];
  world.powerups = [];
  world.floaters = [];
  world.spawnQueue = [];
  world.spawnTimer = 0;
  world.betweenTimer = 0.6;
  world.shake = 0;
  world.flash = 0;
  world.message = 'WAVE 1 INCOMING';
  world.messageTimer = 1.6;
}

// A wave's roster: more bodies from the very first wave, darts harrying
// from wave 1, and orbiters and splitters joining from wave 2 on.
// Weavers zigzag in from wave 2, spitters and chargers from wave 3,
// bombers from wave 4. A surge wave (every 4th, non-boss) fields half
// again as many embers and darts, spawned faster. Every fifth wave is a
// boss wave: the Ember Sovereign, or the Storm Herald on every tenth.
export function buildWaveRoster(world, waveNumber) {
  const roster = [];
  const surge = isSurgeWave(waveNumber) ? surgeRosterMultiplier() : 1;
  const emberCount = Math.round((5 + waveNumber * 2) * surge);
  const dartCount = Math.round(waveNumber * surge);
  const orbiterCount = waveNumber >= 2 ? Math.floor(waveNumber / 2) : 0;
  const splitterCount = waveNumber >= 2 ? Math.floor(waveNumber / 2) : 0;
  const weaverCount = waveNumber >= 2 ? Math.floor(waveNumber / 2) : 0;
  const spitterCount = waveNumber >= 3 ? Math.floor((waveNumber - 1) / 2) : 0;
  const chargerCount = waveNumber >= 3 ? Math.floor((waveNumber - 1) / 2) : 0;
  const bomberCount = waveNumber >= 4 ? Math.floor((waveNumber - 2) / 2) : 0;
  for (let i = 0; i < emberCount; i++) roster.push('ember');
  for (let i = 0; i < dartCount; i++) roster.push('dart');
  for (let i = 0; i < orbiterCount; i++) roster.push('orbiter');
  for (let i = 0; i < splitterCount; i++) roster.push('splitter');
  for (let i = 0; i < weaverCount; i++) roster.push('weaver');
  for (let i = 0; i < spitterCount; i++) roster.push('spitter');
  for (let i = 0; i < chargerCount; i++) roster.push('charger');
  for (let i = 0; i < bomberCount; i++) roster.push('bomber');
  if (isBossWave(waveNumber)) {
    // Boss wave: half the usual guard, the boss leads the rest.
    roster.length = Math.ceil(roster.length / 2);
    roster.push(bossKindForWave(waveNumber));
  }
  // Shuffle so kinds arrive mixed instead of in blocks.
  for (let i = roster.length - 1; i > 0; i--) {
    const j = Math.floor(world.rng() * (i + 1));
    [roster[i], roster[j]] = [roster[j], roster[i]];
  }
  return roster;
}

export function openUpgradeDraft(world, nextWave) {
  // Three distinct upgrades the warden does not already have maxed out.
  const available = UPGRADE_POOL.filter((u) => (world.upgrades[u.id] || 0) < u.max);
  const pool = available.slice();
  const choices = [];
  while (choices.length < 3 && pool.length > 0) {
    const idx = Math.floor(world.rng() * pool.length);
    choices.push(pool.splice(idx, 1)[0]);
  }
  world.draftChoices = choices;
  world.pendingWave = nextWave;
  world.mode = 'upgrade';
  world.enemyBullets = [];
  world.message = '';
  world.messageTimer = 0;
}

export function applyUpgrade(world, upgradeId) {
  const def = UPGRADE_POOL.find((u) => u.id === upgradeId);
  if (!def) return false;
  const level = (world.upgrades[upgradeId] || 0) + 1;
  if (level > def.max) return false;
  world.upgrades[upgradeId] = level;
  world.upgradeCount++;
  const p = world.player;
  if (upgradeId === 'heart') {
    world.maxLives = Math.min(5, world.maxLives + 1);
    world.lives = Math.min(world.maxLives, world.lives + 1);
  } else if (upgradeId === 'bombs') {
    world.bombs = Math.min(MAX_BOMBS + 2, world.bombs + 1);
  }
  addFloater(world, p.x, p.y - 40, def.name + '!', '#39ff88');
  if (world.upgradeCount >= 5) unlockFeat(world, 'full-build');
  if (weaponModCount(world) >= 3) unlockFeat(world, 'weapon-master');
  return true;
}

// Pick a draft card: apply the upgrade, then open the next wave.
export function chooseUpgrade(world, index, sounds) {
  if (world.mode !== 'upgrade') return false;
  const choice = world.draftChoices[index];
  if (!choice) return false;
  applyUpgrade(world, choice.id);
  world.draftChoices = [];
  const nextWave = world.pendingWave;
  world.pendingWave = 0;
  world.mode = 'playing';
  beginWave(world, nextWave, sounds);
  return true;
}

export function beginWave(world, waveNumber, sounds) {
  world.wave = waveNumber;
  world.hitsThisWave = 0;
  world.spawnQueue = buildWaveRoster(world, waveNumber);
  world.spawnTimer = 0.4;
  world.message = waveBanner(waveNumber);
  world.messageTimer = 1.6;
  if (waveNumber >= 5) unlockFeat(world, 'wave-5');
  if (waveNumber >= 10) unlockFeat(world, 'wave-10');
  if (isBossWave(waveNumber) && sounds && sounds.bossRoar) sounds.bossRoar();
  if (sounds) sounds.waveStart();
}

function spawnEdgePoint(world) {
  const side = Math.floor(world.rng() * 4);
  const margin = 30;
  if (side === 0) return { x: randomRange(world.rng, margin, ARENA_WIDTH - margin), y: margin };
  if (side === 1) return { x: randomRange(world.rng, margin, ARENA_WIDTH - margin), y: ARENA_HEIGHT - margin };
  if (side === 2) return { x: margin, y: randomRange(world.rng, margin, ARENA_HEIGHT - margin) };
  return { x: ARENA_WIDTH - margin, y: randomRange(world.rng, margin, ARENA_HEIGHT - margin) };
}

export function spawnEnemy(world, kind) {
  const tuning = ENEMY_TUNING[kind];
  const at = kind === 'boss' || kind === 'herald'
    ? { x: ARENA_WIDTH / 2, y: 150 }
    : spawnEdgePoint(world);
  const speedBoost = 1 + (world.wave - 1) * 0.08;
  const health = kind === 'boss' || kind === 'herald'
    ? BOSS_BASE_HEALTH + BOSS_HEALTH_PER_WAVE * world.wave
    : tuning.health;
  const enemy = {
    kind,
    x: at.x,
    y: at.y,
    vx: 0,
    vy: 0,
    radius: tuning.radius,
    health,
    maxHealth: health,
    speed: tuning.speed * speedBoost,
    angle: randomAngle(world.rng),
    orbitDir: world.rng() < 0.5 ? -1 : 1,
    wobble: randomRange(world.rng, 0, Math.PI * 2),
    flashTimer: 0,
    grazed: false,
    elite: false,
    orbitalTimer: 0,
    // Spitter / boss shot clock, charger state machine, boss phase.
    fireTimer: randomRange(world.rng, 1.2, 2.4),
    burstTimer: randomRange(world.rng, 1.8, 2.6),
    spiralAngle: randomRange(world.rng, 0, Math.PI * 2),
    chargeState: 'hunt',
    chargeTimer: randomRange(world.rng, 1.0, 2.0),
    chargeX: 0,
    chargeY: 0,
    phase: 1,
  };
  // One in ten ordinary foes arrives elite: tougher, faster, golden,
  // worth triple — the eye learns to hunt the halo.
  if (rollElite(world, kind)) applyElite(enemy);
  world.enemies.push(enemy);
}

function fireEnemyBullet(world, x, y, angle, speed) {
  world.enemyBullets.push({
    x,
    y,
    vx: Math.cos(angle) * (speed || ENEMY_BULLET_SPEED),
    vy: Math.sin(angle) * (speed || ENEMY_BULLET_SPEED),
    radius: ENEMY_BULLET_RADIUS,
    life: 5,
  });
}

// The Sovereign's radial volley: a ring of embers, denser in phase 2.
function fireBossRadial(world, boss) {
  const count = boss.phase >= 2 ? 14 : 10;
  const offset = world.rng() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const angle = offset + (i / count) * Math.PI * 2;
    fireEnemyBullet(world, boss.x, boss.y, angle, ENEMY_BULLET_SPEED * 0.9);
  }
  boss.fireTimer = boss.phase >= 2 ? 1.4 : 2.2;
}

function firePlayerBullet(world, angle, sounds) {
  const p = world.player;
  world.bullets.push({
    x: p.x + Math.cos(angle) * (PLAYER_RADIUS + 8),
    y: p.y + Math.sin(angle) * (PLAYER_RADIUS + 8),
    vx: Math.cos(angle) * BULLET_SPEED,
    vy: Math.sin(angle) * BULLET_SPEED,
    radius: BULLET_RADIUS,
    damage: 1 + (world.upgrades.heavy || 0),
    life: 1.2,
    pierce: bulletPierce(world),
    homing: bulletHomes(world),
    hits: new Set(),
  });
  world.shotsFired++;
  if (sounds) sounds.shoot();
}

export function playerShoot(world, sounds) {
  const p = world.player;
  const spreadLevel = (world.upgrades.spread || 0) + (p.spreadTimer > 0 ? 1 : 0);
  if (spreadLevel > 0) {
    // One extra bullet per spread level, fanned around the aim.
    const total = spreadLevel + 1;
    for (let i = 0; i < total; i++) {
      const offset = (i - (total - 1) / 2) * 0.22;
      firePlayerBullet(world, p.angle + offset, sounds);
    }
  } else {
    firePlayerBullet(world, p.angle, sounds);
  }
}

export function dashSpeed(world) {
  return PLAYER_SPEED * (1 + 0.1 * (world.upgrades.swift || 0));
}

export function dashCooldownSeconds(world) {
  const level = world.upgrades.dash || 0;
  return Math.max(DASH_MIN_COOLDOWN_SECONDS, DASH_COOLDOWN_SECONDS * Math.pow(0.75, level));
}

export function detonateBomb(world, sounds) {
  if (world.bombs <= 0 || world.mode !== 'playing') return false;
  world.bombs--;
  world.flash = 0.5;
  world.shake = 14;
  const victims = world.enemies.slice();
  for (const enemy of victims) {
    burstParticles(world, enemy.x, enemy.y, enemy.kind, 14);
    awardKill(world, enemy, true);
  }
  if (victims.length >= 8) unlockFeat(world, 'bomb-squad');
  world.enemies = [];
  world.enemyBullets = [];
  if (sounds) sounds.bomb();
  return true;
}

export function burstParticles(world, x, y, kind, count) {
  for (let i = 0; i < count; i++) {
    const angle = randomAngle(world.rng);
    const speed = randomRange(world.rng, 60, 320);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomRange(world.rng, 0.3, 0.8),
      maxLife: 0.8,
      size: randomRange(world.rng, 2, 6),
      kind,
    });
  }
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.0 });
}

export function awardKill(world, enemy, byBomb) {
  const base = ENEMY_SCORES[enemy.kind] || 50;
  const eliteBonus = enemy.elite ? ELITE_SCORE_MULTIPLIER : 1;
  const gained = base * eliteBonus * world.multiplier;
  world.score += gained;
  world.kills++;
  world.combo++;
  world.maxCombo = Math.max(world.maxCombo, world.combo);
  world.comboTimer = COMBO_WINDOW_SECONDS;
  world.multiplier = Math.min(MAX_COMBO_MULTIPLIER, 1 + Math.floor(world.combo / 4));
  addFloater(world, enemy.x, enemy.y, '+' + gained, enemy.elite ? '#ffd23e' : '#ffe45e');
  if (enemy.elite) {
    world.elitesSlain++;
    if (world.elitesSlain >= 5) unlockFeat(world, 'elite-hunter');
  }
  if (world.combo >= 10) unlockFeat(world, 'combo-10');
  if (world.kills >= 100) unlockFeat(world, 'century');
  if (world.score >= 10000) unlockFeat(world, 'sharpshooter');
  if (enemy.kind === 'boss') {
    world.bossKills++;
    unlockFeat(world, 'boss-slayer');
    world.score += 500;
    addFloater(world, enemy.x, enemy.y - 50, 'SOVEREIGN DOWN! +500', '#ffb400');
    burstParticles(world, enemy.x, enemy.y, 'boss', 60);
    // The Sovereign drops two gifts for the warden who felled it.
    for (let i = 0; i < 2; i++) {
      world.powerups.push({
        kind: randomPick(world.rng, ['spread', 'shield', 'bomb']),
        x: enemy.x + randomRange(world.rng, -40, 40),
        y: enemy.y + randomRange(world.rng, -40, 40),
        vx: randomRange(world.rng, -30, 30),
        vy: randomRange(world.rng, -30, 30),
        radius: 14,
        life: 12,
        pulse: 0,
      });
    }
  }
  if (enemy.kind === 'herald') {
    world.heraldKills++;
    unlockFeat(world, 'herald-slayer');
    world.score += 1000;
    addFloater(world, enemy.x, enemy.y - 50, 'HERALD DOWN! +1000', '#c96bff');
    burstParticles(world, enemy.x, enemy.y, 'herald', 80);
    for (let i = 0; i < 3; i++) {
      world.powerups.push({
        kind: randomPick(world.rng, ['spread', 'shield', 'bomb']),
        x: enemy.x + randomRange(world.rng, -40, 40),
        y: enemy.y + randomRange(world.rng, -40, 40),
        vx: randomRange(world.rng, -30, 30),
        vy: randomRange(world.rng, -30, 30),
        radius: 14,
        life: 12,
        pulse: 0,
      });
    }
  }
  if (enemy.kind === 'bomber') {
    // The keg bursts into a ring of embers as it dies — the price of a
    // point-blank kill. A bomb's own clear wipes the ring right after.
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      fireEnemyBullet(world, enemy.x, enemy.y, angle, ENEMY_BULLET_SPEED * 0.9);
    }
  }
  if (enemy.kind === 'splitter') {
    for (let i = 0; i < 2; i++) {
      world.enemies.push({
        kind: 'emberling',
        x: enemy.x + randomRange(world.rng, -14, 14),
        y: enemy.y + randomRange(world.rng, -14, 14),
        vx: 0,
        vy: 0,
        radius: ENEMY_TUNING.emberling.radius,
        health: 1,
        maxHealth: 1,
        speed: ENEMY_TUNING.emberling.speed,
        angle: randomAngle(world.rng),
        orbitDir: 1,
        wobble: 0,
        flashTimer: 0,
        grazed: false,
      });
    }
  }
  // A slain enemy sometimes leaves a gift behind — an elite always does.
  if (!byBomb && (enemy.elite || randomChance(world.rng, 0.14))) {
    const kind = randomPick(world.rng, ['spread', 'shield', 'bomb']);
    world.powerups.push({
      kind,
      x: enemy.x,
      y: enemy.y,
      vx: randomRange(world.rng, -30, 30),
      vy: randomRange(world.rng, -30, 30),
      radius: 14,
      life: 9,
      pulse: 0,
    });
  }
}

export function hurtPlayer(world, sounds, cause) {
  const p = world.player;
  if (p.invulnTimer > 0 || world.mode !== 'playing') return;
  if (p.shield) {
    p.shield = false;
    p.invulnTimer = 1.2;
    world.shake = 8;
    burstParticles(world, p.x, p.y, 'shield', 18);
    if (sounds) sounds.enemyHit();
    return;
  }
  world.lives--;
  world.hitsThisWave++;
  p.invulnTimer = PLAYER_INVULN_SECONDS;
  world.shake = 12;
  world.flash = 0.35;
  world.combo = 0;
  world.multiplier = 1;
  world.comboTimer = 0;
  burstParticles(world, p.x, p.y, 'player', 26);
  if (sounds) sounds.playerHurt();
  if (world.lives <= 0) {
    world.mode = 'over';
    // The game over screen names what killed the warden — every death
    // gets its reason, so the next run knows what to dodge.
    world.deathCause = cause || 'the ember horde';
    world.bestScore = Math.max(world.bestScore, world.score);
    world.bestFeats = Math.max(world.bestFeats, world.feats.length);
    burstParticles(world, p.x, p.y, 'player', 60);
    if (sounds) sounds.gameOver();
  }
}

function steerEnemy(world, enemy, dt) {
  const p = world.player;
  const dx = p.x - enemy.x;
  const dy = p.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (enemy.kind === 'dart') {
    enemy.wobble += dt * 3;
    const wob = Math.sin(enemy.wobble) * 0.5;
    const ax = dx / dist;
    const ay = dy / dist;
    enemy.vx = (ax + -ay * wob) * enemy.speed;
    enemy.vy = (ay + ax * wob) * enemy.speed;
  } else if (enemy.kind === 'orbiter') {
    const tangentX = -dy / dist;
    const tangentY = dx / dist;
    const inward = dist > 170 ? 0.7 : -0.4;
    enemy.vx = (tangentX * enemy.orbitDir + (dx / dist) * inward) * enemy.speed;
    enemy.vy = (tangentY * enemy.orbitDir + (dy / dist) * inward) * enemy.speed;
  } else if (enemy.kind === 'weaver') {
    // Sine zigzag: home in on the warden while weaving side to side.
    enemy.wobble += dt * 5;
    const wob = Math.sin(enemy.wobble) * 0.9;
    const ax = dx / dist;
    const ay = dy / dist;
    enemy.vx = (ax + -ay * wob) * enemy.speed;
    enemy.vy = (ay + ax * wob) * enemy.speed;
  } else if (enemy.kind === 'spitter') {
    // Keep its distance and spit a slow, dodgeable ember at the warden.
    const hold = dist < 240 ? -0.6 : dist > 340 ? 0.6 : 0;
    enemy.vx = (dx / dist) * enemy.speed * hold;
    enemy.vy = (dy / dist) * enemy.speed * hold;
    enemy.fireTimer -= dt;
    if (enemy.fireTimer <= 0 && dist < 620) {
      fireEnemyBullet(world, enemy.x, enemy.y, Math.atan2(dy, dx), ENEMY_BULLET_SPEED);
      enemy.fireTimer = 2.6;
    }
  } else if (enemy.kind === 'charger') {
    // Telegraph, then a fast dash at where the warden stood.
    enemy.chargeTimer -= dt;
    if (enemy.chargeState === 'hunt') {
      enemy.vx = (dx / dist) * enemy.speed * 0.6;
      enemy.vy = (dy / dist) * enemy.speed * 0.6;
      if (enemy.chargeTimer <= 0) {
        enemy.chargeState = 'telegraph';
        enemy.chargeTimer = 0.6;
        enemy.chargeX = p.x;
        enemy.chargeY = p.y;
      }
    } else if (enemy.chargeState === 'telegraph') {
      enemy.vx = 0;
      enemy.vy = 0;
      if (enemy.chargeTimer <= 0) {
        enemy.chargeState = 'dash';
        enemy.chargeTimer = 0.5;
        const cdx = enemy.chargeX - enemy.x;
        const cdy = enemy.chargeY - enemy.y;
        const clen = Math.hypot(cdx, cdy) || 1;
        enemy.vx = (cdx / clen) * 520;
        enemy.vy = (cdy / clen) * 520;
      }
    } else if (enemy.chargeState === 'dash') {
      if (enemy.chargeTimer <= 0) {
        enemy.chargeState = 'recover';
        enemy.chargeTimer = 1.0;
        enemy.vx = 0;
        enemy.vy = 0;
      }
    } else {
      enemy.vx *= 1 - 3 * dt;
      enemy.vy *= 1 - 3 * dt;
      if (enemy.chargeTimer <= 0) {
        enemy.chargeState = 'hunt';
        enemy.chargeTimer = randomRange(world.rng, 1.2, 2.2);
      }
    }
  } else if (enemy.kind === 'bomber') {
    // A slow powder keg that drifts at the warden and pulses as it
    // closes in — kill it at range, because up close it bursts into
    // a ring of embers when it dies.
    enemy.wobble += dt * 6;
    const pulse = 1 + Math.sin(enemy.wobble) * 0.25;
    enemy.vx = (dx / dist) * enemy.speed * pulse;
    enemy.vy = (dy / dist) * enemy.speed * pulse;
  } else if (enemy.kind === 'herald') {
    // The Storm Herald weaves a spiral stream and answers with aimed
    // bursts. Below half health it doubles its tempo — the enraged storm.
    if (enemy.health <= enemy.maxHealth / 2 && enemy.phase === 1) {
      enemy.phase = 2;
      world.message = 'THE HERALD UNLEASHES THE STORM!';
      world.messageTimer = 1.4;
    }
    enemy.wobble += dt * (enemy.phase >= 2 ? 1.1 : 0.7);
    const targetX = ARENA_WIDTH / 2 + Math.sin(enemy.wobble) * 420;
    const targetY = 190 + Math.cos(enemy.wobble * 0.6) * 80;
    enemy.vx = (targetX - enemy.x) * 0.9;
    enemy.vy = (targetY - enemy.y) * 0.9;
    enemy.fireTimer -= dt;
    if (enemy.fireTimer <= 0) fireHeraldSpiral(world, enemy);
    enemy.burstTimer -= dt;
    if (enemy.burstTimer <= 0) fireHeraldBurst(world, enemy);
  } else if (enemy.kind === 'boss') {
    // The Sovereign drifts across the top third, strafing in a slow sine,
    // and fires radial volleys. Below half health it turns faster and
    // shoots denser rings.
    if (enemy.health <= enemy.maxHealth / 2 && enemy.phase === 1) {
      enemy.phase = 2;
      world.message = 'THE SOVEREIGN RAGES!';
      world.messageTimer = 1.4;
    }
    enemy.wobble += dt * (enemy.phase >= 2 ? 1.4 : 0.8);
    const targetX = ARENA_WIDTH / 2 + Math.sin(enemy.wobble) * 380;
    const targetY = 170 + Math.cos(enemy.wobble * 0.7) * 70;
    enemy.vx = (targetX - enemy.x) * 0.9;
    enemy.vy = (targetY - enemy.y) * 0.9;
    enemy.fireTimer -= dt;
    if (enemy.fireTimer <= 0) fireBossRadial(world, enemy);
  } else {
    enemy.vx = (dx / dist) * enemy.speed;
    enemy.vy = (dy / dist) * enemy.speed;
  }
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  enemy.angle = Math.atan2(enemy.vy, enemy.vx);
  if (enemy.flashTimer > 0) enemy.flashTimer -= dt;
  if (enemy.orbitalTimer > 0) enemy.orbitalTimer -= dt;
}

export function updateWorld(world, controls, dt, sounds) {
  if (world.mode !== 'playing') return;
  world.time += dt;
  const p = world.player;

  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }
  if (world.messageTimer > 0) world.messageTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.6);
  if (p.invulnTimer > 0) p.invulnTimer -= dt;
  if (p.spreadTimer > 0) p.spreadTimer -= dt;
  if (p.fireTimer > 0) p.fireTimer -= dt;
  if (p.dashTimer > 0) p.dashTimer -= dt;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;

  // Dash: Shift bursts the warden along its current move direction,
  // invulnerable for the burst, then the cooldown bar refills.
  if (controls.dashPressed && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    const moveNow = controls.moveVector();
    const len = Math.hypot(moveNow.x, moveNow.y);
    if (len > 0.1) {
      p.dashX = moveNow.x / len;
      p.dashY = moveNow.y / len;
    } else {
      p.dashX = Math.cos(p.angle);
      p.dashY = Math.sin(p.angle);
    }
    p.dashTimer = DASH_DURATION_SECONDS;
    p.dashCooldown = dashCooldownSeconds(world);
    p.invulnTimer = Math.max(p.invulnTimer, DASH_DURATION_SECONDS + 0.05);
    world.dashes++;
    if (world.dashes >= 20) unlockFeat(world, 'dasher');
    burstParticles(world, p.x, p.y, 'player', 8);
    if (sounds) sounds.dash();
  }

  // Move the warden and aim at the pointer.
  const move = controls.moveVector();
  const speed = p.dashTimer > 0 ? dashSpeed(world) * DASH_SPEED_MULTIPLIER : dashSpeed(world);
  const mx = p.dashTimer > 0 ? p.dashX : move.x;
  const my = p.dashTimer > 0 ? p.dashY : move.y;
  p.x += mx * speed * dt;
  p.y += my * speed * dt;
  p.x = Math.max(PLAYER_RADIUS + 8, Math.min(ARENA_WIDTH - PLAYER_RADIUS - 8, p.x));
  p.y = Math.max(PLAYER_RADIUS + 8, Math.min(ARENA_HEIGHT - PLAYER_RADIUS - 8, p.y));
  p.thrust = Math.hypot(move.x, move.y);
  p.angle = Math.atan2(controls.mouseY - p.y, controls.mouseX - p.x);

  const fireInterval = FIRE_INTERVAL * Math.pow(0.85, world.upgrades.rapid || 0);
  if (controls.mouseHeld && p.fireTimer <= 0) {
    playerShoot(world, sounds);
    p.fireTimer = fireInterval;
  }
  if (controls.bombPressed) {
    detonateBomb(world, sounds);
  }

  // Feed the next wave, then trickle its roster in from the edges.
  // A cleared wave opens the upgrade draft instead of jumping straight
  // on: the warden picks one of three upgrades, then the next wave begins.
  if (world.spawnQueue.length === 0 && world.enemies.length === 0) {
    if (world.wave === 0) {
      beginWave(world, 1, sounds);
    } else if (world.betweenTimer <= 0) {
      if (world.hitsThisWave === 0 && world.wave >= 1) unlockFeat(world, 'flawless');
      if (isSurgeWave(world.wave)) unlockFeat(world, 'surge-survivor');
      world.score += WAVE_CLEAR_BONUS;
      addFloater(world, ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 60, 'WAVE BONUS +' + WAVE_CLEAR_BONUS, '#39ff88');
      openUpgradeDraft(world, world.wave + 1);
      // Re-arm the breather here, at the advance itself. (A former
      // trailing reset re-armed it the same frame the countdown crossed
      // zero, so the next wave never began and a cleared arena stalled.)
      world.betweenTimer = 1.4;
    } else {
      world.betweenTimer -= dt;
    }
  } else if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnEnemy(world, world.spawnQueue.shift());
      world.spawnTimer = isSurgeWave(world.wave)
        ? surgeSpawnInterval(world.wave)
        : Math.max(0.18, 0.78 - world.wave * 0.05);
    }
  }

  // Bullets fly straight and die at the arena wall — unless they home.
  for (const bullet of world.bullets) {
    if (bullet.homing) steerHomingBullet(world, bullet, dt);
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
  }
  world.bullets = world.bullets.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < ARENA_WIDTH + 20 && b.y > -20 && b.y < ARENA_HEIGHT + 20,
  );

  for (const enemy of world.enemies) steerEnemy(world, enemy, dt);

  // Orbital blades circle the warden and cut whatever they touch, once
  // per foe per third of a second — the blades never one-shot a boss.
  updateOrbitals(world, dt);
  const orbitalKills = new Set();
  if (world.orbitals.length > 0) {
    for (const blade of orbitalBladePositions(world)) {
      for (let ei = 0; ei < world.enemies.length; ei++) {
        const enemy = world.enemies[ei];
        if ((enemy.orbitalTimer || 0) > 0) continue;
        const dx = blade.x - enemy.x;
        const dy = blade.y - enemy.y;
        const reach = enemy.radius + 14;
        if (dx * dx + dy * dy < reach * reach) {
          enemy.health -= 1;
          enemy.flashTimer = 0.12;
          enemy.orbitalTimer = 0.35;
          burstParticles(world, blade.x, blade.y, enemy.kind, 3);
          if (enemy.health <= 0) orbitalKills.add(ei);
        }
      }
    }
  }

  // Bullet hits: one bullet, one enemy, then the bullet is spent —
  // unless it pierces, in which case it flies on through its next foes.
  const spentBullets = new Set();
  const deadEnemies = new Set(orbitalKills);
  for (let bi = 0; bi < world.bullets.length; bi++) {
    const bullet = world.bullets[bi];
    for (let ei = 0; ei < world.enemies.length; ei++) {
      const enemy = world.enemies[ei];
      if (bullet.hits.has(enemy)) continue;
      const dx = bullet.x - enemy.x;
      const dy = bullet.y - enemy.y;
      const reach = bullet.radius + enemy.radius;
      if (dx * dx + dy * dy < reach * reach) {
        bullet.hits.add(enemy);
        enemy.health -= bullet.damage || 1;
        enemy.flashTimer = 0.12;
        burstParticles(world, bullet.x, bullet.y, enemy.kind, 4);
        if (enemy.health <= 0) {
          deadEnemies.add(ei);
        } else if (sounds) {
          sounds.enemyHit();
        }
        if (bullet.pierce > 0) {
          bullet.pierce--;
          continue;
        }
        spentBullets.add(bi);
        break;
      }
    }
  }
  world.bullets = world.bullets.filter((_, i) => !spentBullets.has(i));
  const slain = world.enemies.filter((_, i) => deadEnemies.has(i));
  world.enemies = world.enemies.filter((_, i) => !deadEnemies.has(i));
  for (const enemy of slain) {
    burstParticles(world, enemy.x, enemy.y, enemy.kind, 16);
    if (sounds) sounds.explosion();
    awardKill(world, enemy, false);
  }

  // Enemy bullets: spitter shots and Sovereign rings fly on, and a hit
  // on the warden costs a life just like a touch does.
  for (const bullet of world.enemyBullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
  }
  world.enemyBullets = world.enemyBullets.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < ARENA_WIDTH + 20 && b.y > -20 && b.y < ARENA_HEIGHT + 20,
  );
  let bulletHitIndex = -1;
  for (let i = 0; i < world.enemyBullets.length; i++) {
    const b = world.enemyBullets[i];
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const reach = b.radius + PLAYER_RADIUS - 4;
    if (dx * dx + dy * dy < reach * reach) {
      bulletHitIndex = i;
      break;
    }
  }
  if (bulletHitIndex >= 0) {
    world.enemyBullets.splice(bulletHitIndex, 1);
    hurtPlayer(world, sounds, 'enemy fire');
    if (world.mode !== 'playing') return;
  }

  // Enemy touch: the warden takes the hit, the enemy burns out too.
  const touched = [];
  for (let ei = 0; ei < world.enemies.length; ei++) {
    const enemy = world.enemies[ei];
    const dx = enemy.x - p.x;
    const dy = enemy.y - p.y;
    const reach = enemy.radius + PLAYER_RADIUS - 4;
    if (dx * dx + dy * dy < reach * reach) touched.push(ei);
  }
  if (touched.length > 0) {
    const first = world.enemies[touched[0]];
    burstParticles(world, first.x, first.y, first.kind, 12);
    // Ramming burns a normal foe out, but the Sovereign and the Herald
    // are too massive to die by touch — they stay, and the warden
    // still takes the hit.
    const burnable = touched.filter((i) => world.enemies[i].kind !== 'boss' && world.enemies[i].kind !== 'herald');
    world.enemies = world.enemies.filter((_, i) => !burnable.includes(i));
    hurtPlayer(world, sounds, first.kind);
    if (world.mode !== 'playing') return;
  }

  // Graze bonus: an ember that slips past within a whisker of the hull
  // without touching pays out once — the scoring pays for risk taken.
  for (const enemy of world.enemies) {
    if (enemy.grazed) continue;
    const dx = enemy.x - p.x;
    const dy = enemy.y - p.y;
    const grazeReach = enemy.radius + PLAYER_RADIUS + GRAZE_DISTANCE;
    if (dx * dx + dy * dy < grazeReach * grazeReach) {
      enemy.grazed = true;
      const gained = GRAZE_SCORE * world.multiplier;
      world.score += gained;
      world.grazes++;
      if (world.grazes >= 1) unlockFeat(world, 'first-graze');
      if (world.grazes >= 25) unlockFeat(world, 'grazer');
      addFloater(world, p.x, p.y - 36, 'GRAZE +' + gained, '#4dc3ff');
    }
  }

  // Power-ups drift, expire, and apply on pickup. A magnet upgrade
  // pulls them toward the warden instead of letting them drift away.
  for (const power of world.powerups) {
    const magnetLevel = world.upgrades.magnet || 0;
    if (magnetLevel > 0) {
      const mdx = p.x - power.x;
      const mdy = p.y - power.y;
      const mdist = Math.hypot(mdx, mdy) || 1;
      const pull = 60 * magnetLevel;
      power.vx += (mdx / mdist) * pull * dt * 4;
      power.vy += (mdy / mdist) * pull * dt * 4;
    }
    power.x += power.vx * dt;
    power.y += power.vy * dt;
    power.life -= dt;
    power.pulse += dt * 5;
    if (power.x < 20 || power.x > ARENA_WIDTH - 20) power.vx *= -1;
    if (power.y < 20 || power.y > ARENA_HEIGHT - 20) power.vy *= -1;
    const dx = power.x - p.x;
    const dy = power.y - p.y;
    const reach = power.radius + PLAYER_RADIUS;
    if (dx * dx + dy * dy < reach * reach) {
      power.life = 0;
      if (power.kind === 'spread') {
        p.spreadTimer = SPREAD_SHOT_SECONDS;
        addFloater(world, p.x, p.y - 30, 'SPREAD SHOT!', '#39ff88');
      } else if (power.kind === 'shield') {
        p.shield = true;
        addFloater(world, p.x, p.y - 30, 'SHIELD UP!', '#4dc3ff');
      } else if (power.kind === 'bomb') {
        world.bombs = Math.min(MAX_BOMBS, world.bombs + 1);
        addFloater(world, p.x, p.y - 30, '+1 BOMB', '#ffd23e');
      }
      if (sounds) sounds.powerUp();
    }
  }
  world.powerups = world.powerups.filter((pw) => pw.life > 0);

  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 1 - 2.2 * dt;
    particle.vy *= 1 - 2.2 * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);

  for (const floater of world.floaters) {
    floater.y -= 42 * dt;
    floater.life -= dt;
  }
  world.floaters = world.floaters.filter((fl) => fl.life > 0);
}
