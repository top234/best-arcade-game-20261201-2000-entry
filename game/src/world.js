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
} from './config.js';
import { makeSeededRandom, randomRange, randomPick, randomChance, randomAngle } from './random.js';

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
    mode: 'title', // title | playing | paused | over
    time: 0,
    score: 0,
    bestScore: 0,
    wave: 0,
    lives: PLAYER_LIVES,
    bombs: BOMB_START_COUNT,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    kills: 0,
    grazes: 0,
    shotsFired: 0,
    player: {
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT / 2,
      angle: -Math.PI / 2,
      fireTimer: 0,
      spreadTimer: 0,
      shield: false,
      invulnTimer: 0,
      thrust: 0,
    },
    bullets: [],
    enemies: [],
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

export function startRun(world) {
  world.mode = 'playing';
  world.time = 0;
  world.score = 0;
  world.wave = 0;
  world.lives = PLAYER_LIVES;
  world.bombs = BOMB_START_COUNT;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.kills = 0;
  world.grazes = 0;
  world.shotsFired = 0;
  world.player.x = ARENA_WIDTH / 2;
  world.player.y = ARENA_HEIGHT / 2;
  world.player.angle = -Math.PI / 2;
  world.player.fireTimer = 0;
  world.player.spreadTimer = 0;
  world.player.shield = false;
  world.player.invulnTimer = 0;
  world.bullets = [];
  world.enemies = [];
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
export function buildWaveRoster(world, waveNumber) {
  const roster = [];
  const emberCount = 5 + waveNumber * 2;
  const dartCount = waveNumber;
  const orbiterCount = waveNumber >= 2 ? Math.floor(waveNumber / 2) : 0;
  const splitterCount = waveNumber >= 2 ? Math.floor(waveNumber / 2) : 0;
  for (let i = 0; i < emberCount; i++) roster.push('ember');
  for (let i = 0; i < dartCount; i++) roster.push('dart');
  for (let i = 0; i < orbiterCount; i++) roster.push('orbiter');
  for (let i = 0; i < splitterCount; i++) roster.push('splitter');
  // Shuffle so kinds arrive mixed instead of in blocks.
  for (let i = roster.length - 1; i > 0; i--) {
    const j = Math.floor(world.rng() * (i + 1));
    [roster[i], roster[j]] = [roster[j], roster[i]];
  }
  return roster;
}

export function beginWave(world, waveNumber, sounds) {
  world.wave = waveNumber;
  world.spawnQueue = buildWaveRoster(world, waveNumber);
  world.spawnTimer = 0.4;
  world.message = 'WAVE ' + waveNumber;
  world.messageTimer = 1.4;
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
  const at = spawnEdgePoint(world);
  const speedBoost = 1 + (world.wave - 1) * 0.08;
  world.enemies.push({
    kind,
    x: at.x,
    y: at.y,
    vx: 0,
    vy: 0,
    radius: tuning.radius,
    health: tuning.health,
    maxHealth: tuning.health,
    speed: tuning.speed * speedBoost,
    angle: randomAngle(world.rng),
    orbitDir: world.rng() < 0.5 ? -1 : 1,
    wobble: randomRange(world.rng, 0, Math.PI * 2),
    flashTimer: 0,
    grazed: false,
  });
}

function firePlayerBullet(world, angle, sounds) {
  const p = world.player;
  world.bullets.push({
    x: p.x + Math.cos(angle) * (PLAYER_RADIUS + 8),
    y: p.y + Math.sin(angle) * (PLAYER_RADIUS + 8),
    vx: Math.cos(angle) * BULLET_SPEED,
    vy: Math.sin(angle) * BULLET_SPEED,
    radius: BULLET_RADIUS,
    life: 1.2,
  });
  world.shotsFired++;
  if (sounds) sounds.shoot();
}

export function playerShoot(world, sounds) {
  const p = world.player;
  if (p.spreadTimer > 0) {
    firePlayerBullet(world, p.angle - 0.22, sounds);
    firePlayerBullet(world, p.angle, sounds);
    firePlayerBullet(world, p.angle + 0.22, sounds);
  } else {
    firePlayerBullet(world, p.angle, sounds);
  }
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
  world.enemies = [];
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
  const gained = base * world.multiplier;
  world.score += gained;
  world.kills++;
  world.combo++;
  world.comboTimer = COMBO_WINDOW_SECONDS;
  world.multiplier = Math.min(MAX_COMBO_MULTIPLIER, 1 + Math.floor(world.combo / 4));
  addFloater(world, enemy.x, enemy.y, '+' + gained, '#ffe45e');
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
  // A slain enemy sometimes leaves a gift behind.
  if (!byBomb && randomChance(world.rng, 0.14)) {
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

export function hurtPlayer(world, sounds) {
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
    world.bestScore = Math.max(world.bestScore, world.score);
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
  } else {
    enemy.vx = (dx / dist) * enemy.speed;
    enemy.vy = (dy / dist) * enemy.speed;
  }
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  enemy.angle = Math.atan2(enemy.vy, enemy.vx);
  if (enemy.flashTimer > 0) enemy.flashTimer -= dt;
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

  // Move the warden and aim at the pointer.
  const move = controls.moveVector();
  p.x += move.x * PLAYER_SPEED * dt;
  p.y += move.y * PLAYER_SPEED * dt;
  p.x = Math.max(PLAYER_RADIUS + 8, Math.min(ARENA_WIDTH - PLAYER_RADIUS - 8, p.x));
  p.y = Math.max(PLAYER_RADIUS + 8, Math.min(ARENA_HEIGHT - PLAYER_RADIUS - 8, p.y));
  p.thrust = Math.hypot(move.x, move.y);
  p.angle = Math.atan2(controls.mouseY - p.y, controls.mouseX - p.x);

  if (controls.mouseHeld && p.fireTimer <= 0) {
    playerShoot(world, sounds);
    p.fireTimer = FIRE_INTERVAL;
  }
  if (controls.bombPressed) {
    detonateBomb(world, sounds);
  }

  // Feed the next wave, then trickle its roster in from the edges.
  if (world.spawnQueue.length === 0 && world.enemies.length === 0) {
    if (world.wave === 0) {
      beginWave(world, 1, sounds);
    } else if (world.betweenTimer <= 0) {
      world.score += WAVE_CLEAR_BONUS;
      addFloater(world, ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 60, 'WAVE BONUS +' + WAVE_CLEAR_BONUS, '#39ff88');
      beginWave(world, world.wave + 1, sounds);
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
      world.spawnTimer = Math.max(0.18, 0.78 - world.wave * 0.05);
    }
  }

  // Bullets fly straight and die at the arena wall.
  for (const bullet of world.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
  }
  world.bullets = world.bullets.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < ARENA_WIDTH + 20 && b.y > -20 && b.y < ARENA_HEIGHT + 20,
  );

  for (const enemy of world.enemies) steerEnemy(world, enemy, dt);

  // Bullet hits: one bullet, one enemy, then the bullet is spent.
  const spentBullets = new Set();
  const deadEnemies = new Set();
  for (let bi = 0; bi < world.bullets.length; bi++) {
    const bullet = world.bullets[bi];
    for (let ei = 0; ei < world.enemies.length; ei++) {
      const enemy = world.enemies[ei];
      const dx = bullet.x - enemy.x;
      const dy = bullet.y - enemy.y;
      const reach = bullet.radius + enemy.radius;
      if (dx * dx + dy * dy < reach * reach) {
        spentBullets.add(bi);
        enemy.health--;
        enemy.flashTimer = 0.12;
        burstParticles(world, bullet.x, bullet.y, enemy.kind, 4);
        if (enemy.health <= 0) {
          deadEnemies.add(ei);
        } else if (sounds) {
          sounds.enemyHit();
        }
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
    world.enemies = world.enemies.filter((_, i) => !touched.includes(i));
    hurtPlayer(world, sounds);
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
      addFloater(world, p.x, p.y - 36, 'GRAZE +' + gained, '#4dc3ff');
    }
  }

  // Power-ups drift, expire, and apply on pickup.
  for (const power of world.powerups) {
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
