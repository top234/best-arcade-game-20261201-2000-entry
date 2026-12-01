// Emberfall Arena — keyboard and mouse state, in arena coordinates.
// The game reads this one object; the screenshot bot in shots.js hands the
// world a lookalike instead, so staged scenes play through the same code.

export class InputTracker {
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.pressedQueue = new Set();
    this.mouseX = 640;
    this.mouseY = 300;
    this.mouseHeld = false;
    this.mouseClicked = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressedQueue.add(event.code);
      this.keysDown.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keysDown.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keysDown.clear();
      this.mouseHeld = false;
    });

    canvas.addEventListener('pointermove', (event) => {
      const point = this.toArena(event.clientX, event.clientY);
      this.mouseX = point.x;
      this.mouseY = point.y;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const point = this.toArena(event.clientX, event.clientY);
      this.mouseX = point.x;
      this.mouseY = point.y;
      this.mouseHeld = true;
      this.mouseClicked = true;
      event.preventDefault();
    });
    window.addEventListener('pointerup', () => {
      this.mouseHeld = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  toArena(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  // True once per physical press; the game consumes it so menus do not double-fire.
  wasPressed(code) {
    if (this.pressedQueue.has(code)) {
      this.pressedQueue.delete(code);
      return true;
    }
    return false;
  }

  wasMouseClicked() {
    const clicked = this.mouseClicked;
    this.mouseClicked = false;
    return clicked;
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }
}
