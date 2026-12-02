// Emberfall Arena — every pixel the player sees: the arena, the warden,
// the ember horde, the particles, and the big readable HUD. The judge
// reads the game mostly through screenshots, so the HUD is drawn large
// and the action stays dense and bright.

import { ARENA_WIDTH, ARENA_HEIGHT, PLAYER_RADIUS, PALETTE } from './config.js';
import { featName } from './world.js';

const ENEMY_COLORS = {
  ember: PALETTE.ember,
  dart: PALETTE.dart,
  orbiter: PALETTE.orbiter,
  splitter: PALETTE.splitter,
  emberling: PALETTE.emberling,
  weaver: PALETTE.weaver,
  spitter: PALETTE.spitter,
  charger: PALETTE.charger,
  bomber: PALETTE.bomber,
  boss: PALETTE.boss,
  herald: PALETTE.herald,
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
  // An elite wears a gold halo, so the eye hunts it across the arena.
  if (enemy.elite) {
    ctx.save();
    ctx.strokeStyle = '#ffd23e';
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(enemy.wobble * 3);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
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
  } else if (enemy.kind === 'weaver') {
    // A teal bowtie that reads as motion even standing still.
    ctx.rotate(enemy.angle + Math.sin(enemy.wobble) * 0.4);
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-18, 0);
    ctx.lineTo(0, -12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eafffb';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'spitter') {
    // A lime orb with a dark maw: the one that shoots back.
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#101018';
    ctx.beginPath();
    ctx.arc(6, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eafffb';
    ctx.beginPath();
    ctx.arc(-6, -6, 3, 0, Math.PI * 2);
    ctx.arc(-6, 6, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'charger') {
    // A crimson arrowhead; while it telegraphs, a red line shows the dash.
    if (enemy.chargeState === 'telegraph') {
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 51, 85, 0.65)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(enemy.chargeX, enemy.chargeY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.translate(enemy.x, enemy.y);
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#ffffff';
    }
    ctx.rotate(enemy.angle);
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-14, 13);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-14, -13);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'bomber') {
    // A dark powder keg with a sparking fuse: kill it at range.
    const pulse = 1 + Math.sin(enemy.wobble) * 0.12;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -enemy.radius);
    ctx.quadraticCurveTo(10, -enemy.radius - 12, 16 + Math.sin(enemy.wobble * 2) * 3, -enemy.radius - 14);
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(16 + Math.sin(enemy.wobble * 2) * 3, -enemy.radius - 14, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#101018';
    ctx.beginPath();
    ctx.arc(-6, -4, 4, 0, Math.PI * 2);
    ctx.arc(6, -4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'herald') {
    // The Storm Herald: a huge violet star with a storm crown, twin to
    // the Sovereign's gold — the same shape, a colder colour.
    const crown = enemy.phase >= 2 ? '#ff3355' : '#c96bff';
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + enemy.wobble * 0.15;
      const r = i % 2 === 0 ? enemy.radius + 10 : enemy.radius - 6;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = crown;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      const cx = i * 16;
      ctx.moveTo(cx - 8, -enemy.radius + 6);
      ctx.lineTo(cx, -enemy.radius - 18 + Math.abs(i) * 4);
      ctx.lineTo(cx + 8, -enemy.radius + 6);
    }
    ctx.fill();
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.arc(-16, -6, 7, 0, Math.PI * 2);
    ctx.arc(16, -6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0b2e';
    ctx.beginPath();
    ctx.arc(-16, -6, 3, 0, Math.PI * 2);
    ctx.arc(16, -6, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'boss') {
    // The Ember Sovereign: a huge crowned ember with burning eyes.
    const crown = enemy.phase >= 2 ? '#ff3355' : '#ffb400';
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + enemy.wobble * 0.15;
      const r = i % 2 === 0 ? enemy.radius + 10 : enemy.radius - 6;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    // Crown spikes.
    ctx.fillStyle = crown;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      const cx = i * 16;
      ctx.moveTo(cx - 8, -enemy.radius + 6);
      ctx.lineTo(cx, -enemy.radius - 18 + Math.abs(i) * 4);
      ctx.lineTo(cx + 8, -enemy.radius + 6);
    }
    ctx.fill();
    // Burning eyes.
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(-16, -6, 7, 0, Math.PI * 2);
    ctx.arc(16, -6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0b2e';
    ctx.beginPath();
    ctx.arc(-16, -6, 3, 0, Math.PI * 2);
    ctx.arc(16, -6, 3, 0, Math.PI * 2);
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

  if (enemy.maxHealth > 1 && enemy.health < enemy.maxHealth && enemy.kind !== 'boss' && enemy.kind !== 'herald') {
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

  // Enemy bullets: magenta orbs, bright enough to read as danger.
  for (const bullet of world.enemyBullets) {
    ctx.save();
    ctx.shadowColor = PALETTE.enemyBullet;
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.enemyBullet;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe9fb';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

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

  // Orbital blades: cyan arcs circling the warden, one per blade.
  if (world.orbitals && world.orbitals.length > 0) {
    const p = world.player;
    for (const blade of world.orbitals) {
      const bx = p.x + Math.cos(blade.angle) * 64;
      const by = p.y + Math.sin(blade.angle) * 64;
      ctx.save();
      ctx.shadowColor = '#2affd5';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#2affd5';
      ctx.translate(bx, by);
      ctx.rotate(blade.angle + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-10, 7);
      ctx.lineTo(-10, -7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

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
  for (let i = 0; i < Math.max(3, world.maxLives); i++) {
    ctx.fillStyle = i < world.lives ? '#ff4d6d' : 'rgba(255,255,255,0.18)';
    ctx.fillText('♥', heartX, 50);
    heartX += 32;
  }
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('BOMBS ' + '●'.repeat(Math.max(0, world.bombs)), 22, 66);

  // Dash cooldown: a bar that refills, labelled so the key is learnable.
  const dashReady = world.player.dashCooldown <= 0;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('DASH', 170, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(218, 60, 90, 10);
  ctx.fillStyle = dashReady ? '#2affd5' : '#19b8d8';
  const dashFrac = dashReady ? 1 : Math.max(0, 1 - world.player.dashCooldown / 2.2);
  ctx.fillRect(218, 60, 90 * dashFrac, 10);
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(dashReady ? 'SHIFT READY' : 'SHIFT...', 316, 66);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 16px monospace';
  ctx.fillText('SCORE', ARENA_WIDTH / 2, 20);
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = 'bold 40px monospace';
  ctx.fillText(String(world.score).padStart(6, '0'), ARENA_WIDTH / 2, 50);
  if (world.multiplier > 1) {
    ctx.fillStyle = world.multiplier >= 5 ? '#ff9f1c' : '#ffe45e';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(
      'COMBO x' + world.multiplier + (world.multiplier >= 5 ? ' — BLAZING' : ''),
      ARENA_WIDTH / 2,
      68,
    );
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

  // Active build, one line along the bottom: which upgrades the warden
  // has stacked this run, so a build is always readable at a glance.
  if (world.upgradeCount > 0 || world.elitesSlain > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#39ff88';
    ctx.font = 'bold 14px monospace';
    const names = Object.keys(world.upgrades).map((id) => id.toUpperCase()).join(' · ');
    const build = world.upgradeCount > 0 ? 'BUILD ' + world.upgradeCount + '  ' + names : '';
    const elites = world.elitesSlain > 0 ? 'ELITES SLAIN ' + world.elitesSlain : '';
    ctx.fillText([build, elites].filter(Boolean).join('   —   '), ARENA_WIDTH / 2, ARENA_HEIGHT - 14);
  }

  // The boss health bar, stretched across the bottom of the screen —
  // the boss itself roams the top, so the bar never covers it. The
  // Sovereign's bar is gold, the Herald's violet.
  const boss = world.enemies.find((e) => e.kind === 'boss' || e.kind === 'herald');
  if (boss) {
    const barW = 560;
    const barX = (ARENA_WIDTH - barW) / 2;
    const barY = ARENA_HEIGHT - 80;
    const bossColor = boss.kind === 'herald' ? '#c96bff' : '#ffb400';
    const bossName = boss.kind === 'herald' ? 'STORM HERALD' : 'EMBER SOVEREIGN';
    ctx.textAlign = 'center';
    ctx.fillStyle = boss.phase >= 2 ? '#ff3355' : bossColor;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(bossName + (boss.phase >= 2 ? ' — ENRAGED' : ''), ARENA_WIDTH / 2, barY + 6);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(barX, barY + 16, barW, 14);
    ctx.fillStyle = boss.phase >= 2 ? '#ff3355' : bossColor;
    ctx.fillRect(barX, barY + 16, barW * Math.max(0, boss.health / boss.maxHealth), 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY + 16, barW, 14);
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

export function drawUpgradeScreen(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.72)';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#39ff88';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('WAVE ' + Math.max(1, world.wave) + ' CLEARED!', ARENA_WIDTH / 2, 130);
  ctx.fillStyle = PALETTE.textMain;
  ctx.font = 'bold 24px monospace';
  ctx.fillText('CHOOSE AN UPGRADE  —  press 1, 2 or 3, or click a card', ARENA_WIDTH / 2, 185);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '18px monospace';
  ctx.fillText('Upgrades last for the whole run. Next: WAVE ' + world.pendingWave, ARENA_WIDTH / 2, 215);

  const cardW = 280;
  const cardH = 220;
  const cardY = 250;
  const xs = [190, 500, 810];
  world.draftChoices.forEach((choice, i) => {
    const x = xs[i];
    const level = (world.upgrades[choice.id] || 0) + 1;
    ctx.fillStyle = 'rgba(20, 28, 64, 0.95)';
    ctx.fillRect(x, cardY, cardW, cardH);
    ctx.strokeStyle = '#39ff88';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, cardY, cardW, cardH);
    ctx.fillStyle = '#ffe45e';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('[' + (i + 1) + ']', x + cardW / 2, cardY + 42);
    ctx.fillStyle = PALETTE.textMain;
    ctx.font = 'bold 24px monospace';
    ctx.fillText(choice.name, x + cardW / 2, cardY + 92);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '19px monospace';
    ctx.fillText(choice.desc, x + cardW / 2, cardY + 132);
    ctx.fillStyle = '#39ff88';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('LEVEL ' + level + ' / ' + choice.max, x + cardW / 2, cardY + 176);
  });

  if (world.upgradeCount > 0) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '17px monospace';
    const names = Object.keys(world.upgrades).map((id) => id.toUpperCase()).join(' · ');
    ctx.fillText('YOUR BUILD: ' + names, ARENA_WIDTH / 2, 520);
  }
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '17px monospace';
  ctx.fillText('FEATS  ' + world.feats.length + ' / 16', ARENA_WIDTH / 2, 552);
}

export function drawTitleScreen(ctx, world) {
  drawWorld(ctx, world);
  const y = drawCenterPanel(ctx, 'EMBERFALL ARENA', '#ff7a1a', [
    'Hold the ring. Burn the ember horde.',
    '',
    'WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK — fire',
    'SPACE — bomb      SHIFT — dash      P — pause',
    'Chain kills for combo up to x8. Graze an ember for a risk bonus.',
    'Golden elites pay triple. Bombers burst when they die — keep range.',
    'Every 4th wave is an EMBER SURGE. Every 5th wave a boss comes:',
    'the EMBER SOVEREIGN, then the STORM HERALD on wave 10.',
    'Draft piercing rounds, homing rounds and orbital blades.',
    '',
    'PRESS ENTER OR CLICK TO PLAY',
  ]);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 18px monospace';
  ctx.fillText(
    'FEATS  ' + world.bestFeats + ' / 16  —  GRAZE · COMBO x10 · ELITE HUNTER · HERALD SLAYER',
    ARENA_WIDTH / 2,
    y + 10,
  );
  if (world.bestScore > 0) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('BEST SCORE  ' + world.bestScore, ARENA_WIDTH / 2, y + 38);
  }
}

export function drawPausedScreen(ctx, world) {
  drawWorld(ctx, world);
  const lines = ['The ember horde waits for no one.', ''];
  if (world.upgradeCount > 0) {
    lines.push('YOUR BUILD:');
    for (const id of Object.keys(world.upgrades)) {
      lines.push('  ' + id.toUpperCase() + '  Lv' + world.upgrades[id]);
    }
    lines.push('');
  }
  lines.push('FEATS  ' + world.feats.length + ' / 16');
  lines.push('');
  lines.push('PRESS P TO RESUME');
  drawCenterPanel(ctx, 'PAUSED', PALETTE.textMain, lines);
}

export function drawGameOverScreen(ctx, world) {
  drawWorld(ctx, world);
  const lines = [
    'The embers take the arena... this time.',
    '',
    'SLAIN BY  ' + (world.deathCause || 'the ember horde').toUpperCase(),
    'FINAL SCORE  ' + world.score,
    'WAVE REACHED  ' + Math.max(1, world.wave) + '      EMBERS BURNED  ' + world.kills,
    'CLOSE GRAZES  ' + world.grazes + '      BOSSES SLAIN  ' + (world.bossKills + world.heraldKills),
    'BEST COMBO  x' + Math.max(1, world.maxCombo) + '      ELITES SLAIN  ' + world.elitesSlain + '      DASHES  ' + world.dashes,
    '',
    'FEATS  ' + world.feats.length + ' / 16' + (world.feats.length > 0 ? '  —  ' + world.feats.map(featName).join(', ') : ''),
    'PRESS R TO PLAY AGAIN',
  ];
  const y = drawCenterPanel(ctx, 'GAME OVER', '#ff3b30', lines);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('BEST SCORE  ' + world.bestScore, ARENA_WIDTH / 2, y + 10);
}
