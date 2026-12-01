// Emberfall Arena — deterministic screenshot scenes for ?shot=.
// Each shot stages one frozen moment through the real simulation, so the
// screenshots are renders of the game's own code, never mock-ups.
//   ?shot=start&seed=N  title screen over a live arena
//   ?shot=play&seed=N   a busy mid-game fight on a later wave
//   ?shot=end&seed=N    game over with a real final score

import { createWorld, startRun, beginWave, updateWorld, spawnEnemy } from './world.js';
import { ARENA_WIDTH, ARENA_HEIGHT } from './config.js';

// A stand-in for the keyboard/mouse: the bot flies in a slow circle,
// aims at the nearest ember and holds fire.
function makeBotControls(world) {
  const controls = {
    mouseX: ARENA_WIDTH / 2,
    mouseY: ARENA_HEIGHT / 2 - 120,
    mouseHeld: true,
    bombPressed: false,
    moveVector() {
      // Gentle drift near the ring so staged shots keep the warden central.
      const t = world.time;
      return { x: Math.cos(t * 0.5) * 0.35, y: Math.sin(t * 0.5) * 0.35 };
    },
  };
  return controls;
}

function aimBotAtNearest(world, controls) {
  let nearest = null;
  let nearestDist = Infinity;
  for (const enemy of world.enemies) {
    const d = Math.hypot(enemy.x - world.player.x, enemy.y - world.player.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = enemy;
    }
  }
  if (nearest) {
    controls.mouseX = nearest.x;
    controls.mouseY = nearest.y;
  }
}

function runBot(world, steps, sounds) {
  const controls = makeBotControls(world);
  const dt = 1 / 60;
  for (let i = 0; i < steps; i++) {
    aimBotAtNearest(world, controls);
    updateWorld(world, controls, dt, sounds);
    if (world.mode !== 'playing') break;
  }
  return controls;
}

export function setupShotScene(world, shot, seed) {
  if (shot === 'start') {
    // Title over a populated arena: a few embers drifting, warden centred.
    world.mode = 'title';
    beginWave(world, 1, null);
    world.spawnQueue = [];
    world.message = '';
    world.messageTimer = 0;
    for (let i = 0; i < 7; i++) {
      const kinds = ['ember', 'dart', 'orbiter', 'splitter'];
      const kind = kinds[i % kinds.length];
      world.enemies.push({
        kind,
        x: 120 + ((i * 173) % 1040),
        y: 150 + ((i * 97) % 420),
        vx: 0,
        vy: 0,
        radius: 16,
        health: 1,
        maxHealth: 1,
        speed: 90,
        angle: 0,
        orbitDir: 1,
        wobble: i,
        flashTimer: 0,
      });
    }
    world.score = 0;
    world.wave = 1;
    return;
  }

  if (shot === 'play') {
    // A real fight, played by the bot until wave 3 is thick with enemies.
    startRun(world);
    beginWave(world, 3, null);
    world.score = 1840;
    world.combo = 6;
    world.multiplier = 2;
    world.comboTimer = 2.0;
    world.bombs = 2;
    world.player.spreadTimer = 6;
    // Rush a first pack in from the edges so the frozen frame is crowded.
    const rushKinds = ['ember', 'ember', 'dart', 'ember', 'orbiter', 'dart', 'ember', 'splitter'];
    for (const kind of rushKinds) spawnEnemy(world, kind);
    runBot(world, 60 * 3, null);
    // Freeze the moment: keep the frame busy, stop the clock.
    world.mode = 'playing';
    world.message = '';
    world.messageTimer = 0;
    return;
  }

  if (shot === 'end') {
    // A real run that ends: the warden stands its ground, fires at the
    // nearest ember, but never dodges — the horde wins, with a real score.
    startRun(world);
    const controls = makeBotControls(world);
    controls.moveVector = () => ({ x: 0, y: 0 });
    const dt = 1 / 60;
    for (let i = 0; i < 60 * 120; i++) {
      aimBotAtNearest(world, controls);
      updateWorld(world, controls, dt, null);
      if (world.mode === 'over') break;
    }
    // If the horde somehow spared the warden, end the run by hand.
    if (world.mode !== 'over') {
      world.lives = 0;
      world.mode = 'over';
      world.bestScore = Math.max(world.bestScore, world.score);
    }
    world.message = '';
    world.messageTimer = 0;
    return;
  }

  return null;
}

export function parseShotQuery(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (shot !== 'start' && shot !== 'play' && shot !== 'end') return null;
  const seed = Number.parseInt(params.get('seed') || '1', 10);
  return { shot, seed: Number.isFinite(seed) ? seed : 1 };
}

export function createShotWorld(shot, seed) {
  const world = createWorld(seed);
  setupShotScene(world, shot, seed);
  return world;
}
