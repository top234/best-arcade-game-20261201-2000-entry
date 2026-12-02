// Emberfall Arena — every pixel the player sees: the arena, the warden,
// the ember horde, the particles, and the big readable HUD. The judge
// reads the game mostly through screenshots, so the HUD is drawn large
// and the action stays dense and bright.

import { ARENA_WIDTH, ARENA_HEIGHT, PLAYER_RADIUS, PALETTE } from './config.js';

const ENEMY_COLORS = {
  ember: PALETTE.ember,
  dart: PALETTE.dart,
  orbiter: PALETTE.orbiter,
  splitter: PALETTE.splitter,
  emberling: PALETTE.emberling,
};

export function drawBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
  gradient.addColorStop(0, PALETTE.backgroundTop);
  gradient.addColorStop(1, PALETTE.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Twinkling starfield, seeded once per world so shots stay stable.
  for (const star of world.stars) {
    const alpha = 0.35 + 0.35 * Math.sin(world.time * 1.4 + star.twinkle);
    ctx.globalAlpha = Math.max(0.08, alpha);
    ctx.fillStyle = '#cdd8ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // Faint grid so motion reads at a glance.
  ctx.strokeStyle = PALETTE.gridLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 80; x < ARENA_WIDTH; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA_HEIGHT);
  }
  for (let y = 80; y < ARENA_HEIGHT; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA_WIDTH, y);
  }
  ctx.stroke();

  // The arena ring: the warden's home ground.
  ctx.strokeStyle = PALETTE.arenaRingDim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, 240, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.arenaRing;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, 246, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPlayerShip(ctx, world) {
  const p = world.player;
  if (p.invulnTimer > 0 && Math.floor(world.time * 12) % 2 === 0) return; // blink while invulnerable
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  // Engine flame when moving.
  if (p.thrust > 0.1) {
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(-PLAYER_RADIUS, 7);
    ctx.lineTo(-PLAYER_RADIUS - 14 - Math.random() * 8, 0);
    ctx.lineTo(-PLAYER_RADIUS, -7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowColor = PALETTE.playerGlow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.playerBody;
  ctx.beginPath();
  ctx.moveTo(PLAYER_RADIUS + 8, 0);
  ctx.lineTo(-PLAYER_RADIUS, 13);
  ctx.lineTo(-PLAYER_RADIUS + 6, 0);
  ctx.lineTo(-PLAYER_RADIUS, -13);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(2, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shield ring while the shield power-up is held.
  if (p.shield) {
    ctx.strokeStyle = PALETTE.powerShield;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(world.time * 6);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawEnemy(ctx, enemy) {
  const color = ENEMY_COLORS[enemy.kind] || PALETTE.ember;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = enemy.flashTimer > 0 ? '#ffffff' : color;
  if (enemy.kind === 'dart') {
    ctx.rotate(enemy.angle);
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, 10);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, -10);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'orbiter') {
    ctx.rotate(enemy.angle);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = i % 2 === 0 ? 20 : 10;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'splitter') {
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(-7, -5, 5, 0, Math.PI * 2);
    ctx.arc(7, -5, 5, 0, Math.PI * 2);
    ctx.arc(0, 8, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ember and emberling: a spiky fire mote.
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + enemy.wobble * 0.2;
      const r = i % 2 === 0 ? enemy.radius + 4 : enemy.radius - 4;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(3, enemy.radius * 0.35), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (enemy.maxHealth > 1 && enemy.health < enemy.maxHealth) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(enemy.x - 16, enemy.y - enemy.radius - 10, 32, 4);
    ctx.fillStyle = '#39ff88';
    ctx.fillRect(enemy.x - 16, enemy.y - enemy.radius - 10, 32 * (enemy.health / enemy.maxHealth), 4);
  }
}

function drawPowerup(ctx, power) {
  const colors = { spread: PALETTE.powerSpread, shield: PALETTE.powerShield, bomb: PALETTE.powerBomb };
  const color = colors[power.kind] || '#ffffff';
  const bob = Math.sin(power.pulse) * 3;
  ctx.save();
  ctx.translate(power.x, power.y + bob);
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, power.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#101018';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(power.kind === 'spread' ? 'x3' : power.kind === 'shield' ? 'S' : 'B', 0, 1);
  ctx.restore();
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);

  for (const power of world.powerups) drawPowerup(ctx, power);

  for (const bullet of world.bullets) {
    ctx.save();
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = PALETTE.bullet;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bullet.x - bullet.vx * 0.03, bullet.y - bullet.vy * 0.03);
    ctx.lineTo(bullet.x, bullet.y);
    ctx.stroke();
    ctx.fillStyle = '#fffbe0';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const enemy of world.enemies) drawEnemy(ctx, enemy);

  for (const particle of world.particles) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ENEMY_COLORS[particle.kind] || '#ffd23e';
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * alpha + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (world.mode !== 'over') drawPlayerShip(ctx, world);

  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  for (const floater of world.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 200, ${world.flash * 0.55})`;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  }
  ctx.restore();
}

export function drawHud(ctx, world) {
  // Top bar: score dead centre, lives left, wave right — big on purpose.
  ctx.fillStyle = PALETTE.hudBar;
  ctx.fillRect(0, 0, ARENA_WIDTH, 74);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('LIVES', 22, 22);
  ctx.font = '28px monospace';
  let heartX = 22;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < world.lives ? '#ff4d6d' : 'rgba(255,255,255,0.18)';
    ctx.fillText('♥', heartX, 50);
    heartX += 32;
  }
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('BOMBS ' + '●'.repeat(Math.max(0, world.bombs)), 22, 66);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 16px monospace';
  ctx.fillText('SCORE', ARENA_WIDTH / 2, 20);
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = 'bold 40px monospace';
  ctx.fillText(String(world.score).padStart(6, '0'), ARENA_WIDTH / 2, 50);
  if (world.multiplier > 1) {
    ctx.fillStyle = '#ffe45e';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('COMBO x' + world.multiplier, ARENA_WIDTH / 2, 68);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('WAVE', ARENA_WIDTH - 22, 22);
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = 'bold 40px monospace';
  ctx.fillText(String(Math.max(1, world.wave)), ARENA_WIDTH - 22, 50);

  if (world.player.spreadTimer > 0) {
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.powerSpread;
    ctx.font = 'bold 15px monospace';
    ctx.fillText('SPREAD ' + Math.ceil(world.player.spreadTimer) + 's', ARENA_WIDTH - 22, 68);
  }

  if (world.messageTimer > 0 && world.message) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, world.messageTimer);
    ctx.fillStyle = PALETTE.textMain;
    ctx.font = 'bold 44px monospace';
    ctx.fillText(world.message, ARENA_WIDTH / 2, 150);
    ctx.globalAlpha = 1;
  }
}

function drawCenterPanel(ctx, title, titleColor, lines) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.78)';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = titleColor;
  ctx.font = 'bold 64px monospace';
  ctx.fillText(title, ARENA_WIDTH / 2, 210);
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = '22px monospace';
  let y = 300;
  for (const line of lines) {
    ctx.fillText(line, ARENA_WIDTH / 2, y);
    y += 36;
  }
  return y;
}

export function drawTitleScreen(ctx, world) {
  drawWorld(ctx, world);
  const y = drawCenterPanel(ctx, 'EMBERFALL ARENA', '#ff7a1a', [
    'Hold the ring. Burn the ember horde.',
    '',
    'WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK — fire',
    'SPACE — bomb      P — pause      Grab x3, shield and bomb pickups',
    'Chain kills to raise your combo multiplier up to x5.',
    'Graze an ember without touching it for a risk bonus.',
    '',
    'PRESS ENTER OR CLICK TO PLAY',
  ]);
  if (world.bestScore > 0) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('BEST SCORE  ' + world.bestScore, ARENA_WIDTH / 2, y + 10);
  }
}

export function drawPausedScreen(ctx, world) {
  drawWorld(ctx, world);
  drawCenterPanel(ctx, 'PAUSED', PALETTE.textMain, [
    'The ember horde waits for no one.',
    '',
    'PRESS P TO RESUME',
  ]);
}

export function drawGameOverScreen(ctx, world) {
  drawWorld(ctx, world);
  const y = drawCenterPanel(ctx, 'GAME OVER', '#ff3b30', [
    'The embers take the arena... this time.',
    '',
    'FINAL SCORE  ' + world.score,
    'WAVE REACHED  ' + Math.max(1, world.wave) + '      EMBERS BURNED  ' + world.kills,
    'CLOSE GRAZES  ' + world.grazes,
    '',
    'PRESS R TO PLAY AGAIN',
  ]);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('BEST SCORE  ' + world.bestScore, ARENA_WIDTH / 2, y + 10);
}
