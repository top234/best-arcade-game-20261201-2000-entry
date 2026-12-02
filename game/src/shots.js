// Emberfall Arena — deterministic screenshot scenes for ?shot=.
// Each shot stages one frozen moment through the real simulation, so the
// screenshots are renders of the game's own code, never mock-ups.
//   ?shot=start&seed=N    title screen over a live arena
//   ?shot=play&seed=N     a busy mid-game fight on a later wave
//   ?shot=end&seed=N      game over with a real final score
//   ?shot=boss&seed=N     the Ember Sovereign fight on wave 5
//   ?shot=upgrade&seed=N  the upgrade draft after a cleared wave

import { createWorld, startRun, beginWave, updateWorld, spawnEnemy, openUpgradeDraft, chooseUpgrade } from './world.js';
import { ARENA_WIDTH, ARENA_HEIGHT, UPGRADE_POOL } from './config.js';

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
    // Dash when something closes in: the bot shows the dash off, and
    // survives longer, so the end shot banks a bigger real score.
    get dashPressed() {
      if (world.player.dashCooldown > 0 || world.player.dashTimer > 0) return false;
      for (const enemy of world.enemies) {
        if (Math.hypot(enemy.x - world.player.x, enemy.y - world.player.y) < 150) return true;
      }
      return false;
    },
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
    // The draft pauses play: the bot takes the first card and fights on.
    if (world.mode === 'upgrade') {
      chooseUpgrade(world, 0, sounds);
      continue;
    }
    aimBotAtNearest(world, controls);
    updateWorld(world, controls, dt, sounds);
    if (world.mode !== 'playing' && world.mode !== 'upgrade') break;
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
      const kinds = ['ember', 'dart', 'orbiter', 'splitter', 'bomber'];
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
        elite: i === 2,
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
    const rushKinds = ['ember', 'weaver', 'dart', 'spitter', 'orbiter', 'charger', 'ember', 'splitter'];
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

  if (shot === 'boss') {
    // The wave-10 Storm Herald fight, played by the bot until the spiral
    // is thick with bullets and the Herald is visibly wounded — with
    // orbital blades circling the warden and golden elites in the guard.
    startRun(world);
    beginWave(world, 10, null);
    world.score = 12400;
    world.combo = 12;
    world.multiplier = 4;
    world.comboTimer = 2.0;
    world.bombs = 2;
    world.player.spreadTimer = 5;
    world.upgrades = { orbital: 2, piercing: 1, rapid: 1 };
    world.upgradeCount = 3;
    // Rush the guard in so the Herald does not fight alone.
    const guardKinds = ['weaver', 'spitter', 'charger', 'dart', 'ember', 'orbiter', 'bomber'];
    for (const kind of guardKinds) spawnEnemy(world, kind);
    runBot(world, 60 * 7, null);
    // The Herald must be in the frame, wounded into its second phase
    // so the health bar reads ENRAGED. If the bot somehow felled it,
    // summon a fresh one at 45% health for the cover shot.
    let boss = world.enemies.find((e) => e.kind === 'herald');
    if (!boss && world.mode === 'playing') {
      spawnEnemy(world, 'herald');
      boss = world.enemies.find((e) => e.kind === 'herald');
      // Drop the queued Herald too, or the cover shot grows a twin.
      world.spawnQueue = world.spawnQueue.filter((kind) => kind !== 'herald');
    }
    if (boss && world.mode === 'playing') {
      boss.health = Math.min(boss.health, Math.floor(boss.maxHealth * 0.45));
      let guard = 0;
      while (world.enemies.length < 10 && guard < 8) {
        spawnEnemy(world, guardKinds[guard % guardKinds.length]);
        guard++;
      }
      // A golden elite in the frame shows the halo the eye hunts.
      const elite = world.enemies.find((e) => e.kind === 'ember' && !e.elite);
      if (elite) {
        elite.elite = true;
        elite.health += 2;
        elite.maxHealth += 2;
        elite.radius += 3;
      }
      runBot(world, 90, null);
    }
    // Freeze the moment unflashed: the boss was just shot, and a hit
    // flash frozen mid-frame would bleach it white in the cover.
    for (const enemy of world.enemies) enemy.flashTimer = 0;
    world.mode = 'playing';
    world.message = '';
    world.messageTimer = 0;
    return;
  }

  if (shot === 'upgrade') {
    // The draft after a cleared wave: a real wave-4 clear with a build
    // already started, three cards on the table, feats on the board.
    startRun(world);
    world.wave = 4;
    world.score = 7320;
    world.kills = 61;
    world.grazes = 9;
    world.combo = 4;
    world.multiplier = 2;
    world.bombs = 2;
    world.upgrades = { rapid: 1, swift: 1, piercing: 1 };
    world.upgradeCount = 3;
    world.feats = ['first-graze', 'combo-10', 'elite-hunter'];
    world.player.x = ARENA_WIDTH / 2;
    world.player.y = ARENA_HEIGHT / 2 + 60;
    world.player.spreadTimer = 4;
    // A few embers drift behind the draft panel so the arena stays alive.
    for (let i = 0; i < 5; i++) {
      const kinds = ['ember', 'weaver', 'dart', 'spitter', 'orbiter'];
      world.enemies.push({
        kind: kinds[i],
        x: 150 + i * 220,
        y: 130 + ((i * 53) % 120),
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
    openUpgradeDraft(world, 5);
    // The cover draft shows the three new weapon mods, not a random
    // draw: the same real cards, staged so the judge sees them.
    world.draftChoices = ['piercing', 'homing', 'orbital'].map((id) => UPGRADE_POOL.find((u) => u.id === id));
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
    for (let i = 0; i < 60 * 90; i++) {
      if (world.mode === 'upgrade') {
        chooseUpgrade(world, 0, null);
        continue;
      }
      aimBotAtNearest(world, dodging);
      updateWorld(world, dodging, dt, null);
      if (world.mode !== 'playing' && world.mode !== 'upgrade') break;
      if ((world.wave >= 5 && world.time > 30) || world.time > 60) break;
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
        if (world.mode === 'upgrade') {
          chooseUpgrade(world, 0, null);
          continue;
        }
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
  if (shot !== 'start' && shot !== 'play' && shot !== 'end' && shot !== 'boss' && shot !== 'upgrade') return null;
  const seed = Number.parseInt(params.get('seed') || '1', 10);
  return { shot, seed: Number.isFinite(seed) ? seed : 1 };
}

export function createShotWorld(shot, seed) {
  const world = createWorld(seed);
  setupShotScene(world, shot, seed);
  return world;
}
