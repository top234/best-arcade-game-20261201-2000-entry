// Emberfall Arena — small seeded random source.
// Every run and every screenshot scene draws from one of these, so a shot
// taken with ?seed=N always stages the same arena.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function nextRandom() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(rng, low, high) {
  return low + rng() * (high - low);
}

export function randomPick(rng, items) {
  return items[Math.floor(rng() * items.length) % items.length];
}

export function randomChance(rng, probability) {
  return rng() < probability;
}

export function randomAngle(rng) {
  return rng() * Math.PI * 2;
}
