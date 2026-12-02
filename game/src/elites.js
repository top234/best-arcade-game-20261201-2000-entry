// Emberfall Arena — elite embers: rare golden variants worth triple.
// An elite is the same kind of foe, tougher and faster, with a gold halo
// the eye can spot across the arena — and it always drops a gift.

import { randomChance } from './random.js';

export const ELITE_CHANCE = 0.1;
export const ELITE_SCORE_MULTIPLIER = 3;

export function rollElite(world, kind) {
  if (world.wave < 2) return false;
  if (kind === 'boss' || kind === 'herald' || kind === 'emberling') return false;
  return randomChance(world.rng, ELITE_CHANCE);
}

export function applyElite(enemy) {
  enemy.elite = true;
  enemy.health += 2;
  enemy.maxHealth += 2;
  enemy.speed *= 1.15;
  enemy.radius += 3;
  return enemy;
}
