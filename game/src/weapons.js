// Emberfall Arena — weapon mods from the upgrade draft: piercing rounds,
// homing rounds and orbital blades. Each mod is a draft card the warden
// keeps for the whole run; this file owns what the mods do to a bullet
// and where the blades fly, so world.js only asks it.

// The three draft cards that count as weapon mods, for the WEAPON MASTER feat.
export const WEAPON_MOD_IDS = ['piercing', 'homing', 'orbital'];

export function weaponModCount(world) {
  return WEAPON_MOD_IDS.filter((id) => (world.upgrades[id] || 0) > 0).length;
}

// Piercing: a bullet flies through this many extra foes before it is spent.
export function bulletPierce(world) {
  return world.upgrades.piercing || 0;
}

export function bulletHomes(world) {
  return (world.upgrades.homing || 0) > 0;
}

export function orbitalBladeCount(world) {
  return world.upgrades.orbital || 0;
}

// Blades circle the warden at a fixed ring, one per orbital level.
export function updateOrbitals(world, dt) {
  const want = orbitalBladeCount(world);
  while (world.orbitals.length < want) {
    world.orbitals.push({ angle: (world.orbitals.length / Math.max(1, want)) * Math.PI * 2 });
  }
  world.orbitals.length = want;
  for (const blade of world.orbitals) blade.angle += dt * 2.4;
}

export function orbitalBladePositions(world) {
  const p = world.player;
  return world.orbitals.map((blade) => ({
    x: p.x + Math.cos(blade.angle) * 64,
    y: p.y + Math.sin(blade.angle) * 64,
  }));
}

// A homing bullet bends toward the nearest ember, a little each frame —
// it curves, it never snaps, so dodging still works.
export function steerHomingBullet(world, bullet, dt) {
  let nearest = null;
  let nearestDist = Infinity;
  for (const enemy of world.enemies) {
    const d = Math.hypot(enemy.x - bullet.x, enemy.y - bullet.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = enemy;
    }
  }
  if (!nearest) return;
  const speed = Math.hypot(bullet.vx, bullet.vy) || 760;
  const want = Math.atan2(nearest.y - bullet.y, nearest.x - bullet.x);
  const current = Math.atan2(bullet.vy, bullet.vx);
  let diff = want - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-3.2 * dt, Math.min(3.2 * dt, diff));
  const angle = current + turn;
  bullet.vx = Math.cos(angle) * speed;
  bullet.vy = Math.sin(angle) * speed;
}
