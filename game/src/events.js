// Emberfall Arena — wave events: the Ember Surge and the boss rotation.
// One file owns which wave is special and what that means, so world.js
// only asks "what kind of wave is this?" instead of scattering the math.

export function isBossWave(waveNumber) {
  return waveNumber > 0 && waveNumber % 5 === 0;
}

// Every fourth wave that is not a boss wave is an Ember Surge: the horde
// comes half again as thick and twice as fast off the edges.
export function isSurgeWave(waveNumber) {
  return waveNumber > 0 && waveNumber % 4 === 0 && !isBossWave(waveNumber);
}

// The boss rotates: the Ember Sovereign on waves 5 and 15, the Storm
// Herald — a second, harder boss — on wave 10 and every tenth after.
export function bossKindForWave(waveNumber) {
  return waveNumber % 10 === 0 ? 'herald' : 'boss';
}

export function waveBanner(waveNumber) {
  if (isBossWave(waveNumber)) {
    return bossKindForWave(waveNumber) === 'herald'
      ? 'WAVE ' + waveNumber + ' — STORM HERALD'
      : 'WAVE ' + waveNumber + ' — EMBER SOVEREIGN';
  }
  if (isSurgeWave(waveNumber)) return 'WAVE ' + waveNumber + ' — EMBER SURGE!';
  return 'WAVE ' + waveNumber;
}

// A surge wave fields half again as many embers and darts.
export function surgeRosterMultiplier() {
  return 1.5;
}

// A surge wave spawns its roster noticeably faster off the edges.
export function surgeSpawnInterval(waveNumber) {
  return Math.max(0.12, 0.78 - waveNumber * 0.05 - 0.25);
}
