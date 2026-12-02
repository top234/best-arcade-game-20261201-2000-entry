// Emberfall Arena — deterministic screenshot scenes for ?shot=.
// Each shot stages one frozen moment through the real simulation, so the
// screenshots are renders of the game's own code, never mock-ups.
//   ?shot=start&seed=N  title screen over a live arena
//   ?shot=play&seed=N   a busy mid-game fight on a later wave
//   ?shot=end&seed=N    game over with a real final score

import { createWorld, startRun, beginWave, updateWorld, spawnEnemy } from './world.js';
import { ARENA_WIDTH, ARENA_HEIGHT } from './config.js';

// A stand-in for the keyboard/mouse: the bot steers toward a slow anchor
// circling the arena's centre, aims at the nearest ember and holds fire.
// Steering to an anchor (instead of drifting on a fixed circle) keeps the
// warden near the middle of the frame, where a cover shot needs it.
function makeBotControls(world) {
  const controls = {
    mouseX: ARENA_WIDTH / 2,
    mouseY: ARENA_HEIGHT / 2 - 120,
    mouseHeld: true,
    bombPressed: false,
    moveVector() {
      const anchorX = ARENA_WIDTH / 2 + Math.cos(world.time * 0.6) * 120;
      const anchorY = ARENA_HEIGHT / 2 + Math.sin(world.time * 0.6) * 85;
      const dx = anchorX - world.player.x;
      const dy = anchorY - world.player.y;
      const len = Math.hypot(dx, dy) || 1;
      const scale = Math.min(1, len / 90);
      return { x: (dx / len) * scale, y: (dy / len) * scale };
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
    runBot(world, 60 * 4, null);
    // Top the frame up: a cover shot must never look empty, so if the bot
    // thinned the horde out, more embers close in from the edges.
    let guard = 0;
    while (world.enemies.length < 12 && guard < 12) {
      spawnEnemy(world, rushKinds[guard % rushKinds.length]);
      guard++;
    }
    // Let the fresh pack actually close in without firing, then open fire
    // for a third of a second — the frozen frame shows a swarm mid-attack
    // with bullet streaks in flight, not specks idling at the rim.
    const converging = makeBotControls(world);
    converging.mouseHeld = false;
    for (let i = 0; i < 80; i++) {
      aimBotAtNearest(world, converging);
      updateWorld(world, converging, 1 / 60, null);
      if (world.mode !== 'playing') break;
    }
    if (world.mode === 'playing') runBot(world, 18, null);
    world.player.spreadTimer = Math.max(world.player.spreadTimer, 4);
    // Keep the warden in the middle of its own cover shot.
    const p = world.player;
    if (Math.hypot(p.x - ARENA_WIDTH / 2, p.y - ARENA_HEIGHT / 2) > 190) {
      p.x = ARENA_WIDTH / 2 + 60;
      p.y = ARENA_HEIGHT / 2 + 40;
    }
    // Freeze the moment: keep the frame busy, stop the clock.
    world.mode = 'playing';
    world.message = '';
    world.messageTimer = 0;
    return;
  }

  if (shot === 'end') {
    // A real run that ends the way a good run should: the bot dodges and
    // fights through the early waves first, banks a real score on a later
    // wave, then stands its ground and is overrun — game over with a
    // final score worth showing, not a wave-1 fizzle.
    startRun(world);
    const dt = 1 / 60;
    const dodging = makeBotControls(world);
    for (let i = 0; i < 60 * 75; i++) {
      aimBotAtNearest(world, dodging);
      updateWorld(world, dodging, dt, null);
      if (world.mode !== 'playing') break;
      if ((world.wave >= 3 && world.time > 20) || world.time > 45) break;
    }
    if (world.mode === 'playing') {
      // The death march: no firing, steer straight at the nearest ember
      // until it connects. (Standing still does not work — an orbiter
      // circles a motionless warden forever without ever touching it.)
      const charging = makeBotControls(world);
      charging.mouseHeld = false;
      charging.moveVector = () => {
        let nearest = null;
        let nearestDist = Infinity;
        for (const enemy of world.enemies) {
          const d = Math.hypot(enemy.x - world.player.x, enemy.y - world.player.y);
          if (d < nearestDist) {
            nearestDist = d;
            nearest = enemy;
          }
        }
        if (!nearest) return { x: 0, y: 0 };
        const dx = nearest.x - world.player.x;
        const dy = nearest.y - world.player.y;
        const len = Math.hypot(dx, dy) || 1;
        return { x: dx / len, y: dy / len };
      };
      for (let i = 0; i < 60 * 30; i++) {
        updateWorld(world, charging, dt, null);
        if (world.mode === 'over') break;
      }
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
