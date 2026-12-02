// Emberfall Arena — the Storm Herald, the wave-10 boss.
// The Sovereign (wave 5) fires radial rings; the Herald weaves a spiral
// stream that sweeps the arena and answers with aimed bursts at the
// warden. Below half health it doubles its tempo — the enraged storm.

import { ENEMY_BULLET_SPEED } from './config.js';

function fireBullet(world, x, y, angle, speed) {
  world.enemyBullets.push({
    x,
    y,
    vx: Math.cos(angle) * (speed || ENEMY_BULLET_SPEED),
    vy: Math.sin(angle) * (speed || ENEMY_BULLET_SPEED),
    radius: 6,
    life: 5,
  });
}

// The spiral: three embers at a rotating angle, so the stream sweeps
// around the arena instead of ever sitting still.
export function fireHeraldSpiral(world, boss) {
  boss.spiralAngle += 0.55;
  for (let i = 0; i < 3; i++) {
    fireBullet(world, boss.x, boss.y, boss.spiralAngle + i * 0.22, ENEMY_BULLET_SPEED * 1.05);
  }
  boss.fireTimer = boss.phase >= 2 ? 0.5 : 0.85;
}

// The aimed burst: a fan of five straight at where the warden stands.
export function fireHeraldBurst(world, boss) {
  const p = world.player;
  const base = Math.atan2(p.y - boss.y, p.x - boss.x);
  for (let i = -2; i <= 2; i++) {
    fireBullet(world, boss.x, boss.y, base + i * 0.16, ENEMY_BULLET_SPEED * 1.15);
  }
  boss.burstTimer = boss.phase >= 2 ? 1.5 : 2.3;
}
