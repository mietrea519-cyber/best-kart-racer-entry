// Keyboard and mouse: WASD/arrows drive, Shift drifts, Space spends the
// item, Enter starts, P pauses, R restarts, M mutes. Clicking the canvas
// presses the on-screen buttons; holding the mouse steers toward the pointer.

export class Input {
  constructor(canvas, hooks) {
    this.keys = new Set();
    this.pointer = null;
    this.pointerDown = false;
    this.hooks = hooks;
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(k);
      if (k === ' ') hooks.onItem();
      if (k === 'enter') hooks.onConfirm();
      if (k === 'p' || k === 'escape') hooks.onPause();
      if (k === 'r') hooks.onRestart();
      if (k === 'm') hooks.onMute();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointermove', (e) => { this.pointer = this.toCanvas(canvas, e); });
    canvas.addEventListener('pointerdown', (e) => {
      this.pointer = this.toCanvas(canvas, e);
      this.pointerDown = true;
      hooks.onClick(this.pointer.x, this.pointer.y);
    });
    window.addEventListener('pointerup', () => { this.pointerDown = false; });
  }

  toCanvas(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  control(playerAngle) {
    const k = this.keys;
    let throttle = 0, steer = 0;
    if (k.has('w') || k.has('arrowup')) throttle += 1;
    if (k.has('s') || k.has('arrowdown')) throttle -= 1;
    if (k.has('a') || k.has('arrowleft')) steer -= 1;
    if (k.has('d') || k.has('arrowright')) steer += 1;
    if (this.pointerDown && this.pointer && throttle === 0 && steer === 0) {
      // Mouse driving: hold to accelerate, kart leans toward the pointer side.
      throttle = 1;
      steer = Math.max(-1, Math.min(1, (this.pointer.x - 640) / 260));
    }
    const drift = k.has('shift');
    return { throttle, steer, drift };
  }
}
