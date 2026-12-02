// Emberfall Arena — boot and frame loop: the state machine that owns the
// canvas, the clock and the transitions between title, play, pause and
// game over. The simulation itself lives in world.js; this file only
// drives it and hands each frame to render.js.

import { ARENA_WIDTH, ARENA_HEIGHT } from './config.js';
import { createWorld, startRun, updateWorld, detonateBomb, chooseUpgrade } from './world.js';
import { InputTracker } from './input.js';
import { SoundBank } from './audio.js';
import { drawWorld, drawHud, drawTitleScreen, drawPausedScreen, drawGameOverScreen, drawUpgradeScreen } from './render.js';
import { parseShotQuery, createShotWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = ARENA_WIDTH;
canvas.height = ARENA_HEIGHT;

const shot = parseShotQuery(window.location.search);
const world = shot ? createShotWorld(shot.shot, shot.seed) : createWorld(20261201);
const input = new InputTracker(canvas);
const sounds = new SoundBank();

let frozenShot = Boolean(shot);
let lastTime = performance.now();

function controlsFromInput() {
  return {
    mouseX: input.mouseX,
    mouseY: input.mouseY,
    mouseHeld: input.mouseHeld,
    bombPressed: input.wasPressed('Space') || input.wasPressed('KeyB'),
    dashPressed: input.wasPressed('ShiftLeft') || input.wasPressed('ShiftRight'),
    moveVector() {
      return input.moveVector();
    },
  };
}

// Upgrade draft cards sit in three fixed slots; a click on one picks it.
const DRAFT_CARD_BOUNDS = [
  { x: 190, y: 250, w: 280, h: 220 },
  { x: 500, y: 250, w: 280, h: 220 },
  { x: 810, y: 250, w: 280, h: 220 },
];

function handleUpgradeKeys() {
  if (input.wasPressed('Digit1')) chooseUpgrade(world, 0, sounds);
  else if (input.wasPressed('Digit2')) chooseUpgrade(world, 1, sounds);
  else if (input.wasPressed('Digit3')) chooseUpgrade(world, 2, sounds);
  else if (input.wasMouseClicked()) {
    for (let i = 0; i < DRAFT_CARD_BOUNDS.length; i++) {
      const b = DRAFT_CARD_BOUNDS[i];
      if (input.mouseX >= b.x && input.mouseX <= b.x + b.w && input.mouseY >= b.y && input.mouseY <= b.y + b.h) {
        chooseUpgrade(world, i, sounds);
        break;
      }
    }
  }
}

function handleMenuKeys() {
  if (world.mode === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasMouseClicked()) {
      sounds.unlock();
      startRun(world);
    }
  } else if (world.mode === 'playing') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      world.mode = 'paused';
    }
  } else if (world.mode === 'paused') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasPressed('Enter')) {
      world.mode = 'playing';
    }
  } else if (world.mode === 'over') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasMouseClicked()) {
      sounds.unlock();
      startRun(world);
    }
  } else if (world.mode === 'upgrade') {
    handleUpgradeKeys();
  }
  if (input.wasPressed('KeyM')) {
    sounds.muted = !sounds.muted;
  }
}

function drawFrame() {
  ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  if (world.mode === 'title') {
    drawTitleScreen(ctx, world);
  } else if (world.mode === 'paused') {
    drawPausedScreen(ctx, world);
  } else if (world.mode === 'over') {
    drawGameOverScreen(ctx, world);
    drawHud(ctx, world);
  } else if (world.mode === 'upgrade') {
    drawWorld(ctx, world);
    drawHud(ctx, world);
    drawUpgradeScreen(ctx, world);
  } else {
    drawWorld(ctx, world);
    drawHud(ctx, world);
  }
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  if (!frozenShot) {
    handleMenuKeys();
    if (world.mode === 'playing') {
      // Drain a click left over from the title screen, or it would
      // instantly restart the run the moment the game ends.
      input.wasMouseClicked();
      updateWorld(world, controlsFromInput(), dt, sounds);
    } else if (world.mode === 'title') {
      // Attract mode: the arena breathes behind the title.
      world.time += dt;
    }
  }
  drawFrame();
  requestAnimationFrame(frame);
}

document.addEventListener('pointerdown', () => sounds.unlock(), { once: true });
document.addEventListener('keydown', () => sounds.unlock(), { once: true });

// Read-only handle for automated play-tests (score, wave, mode).
window.__emberfall = { world, input };

requestAnimationFrame(frame);
