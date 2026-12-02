// Keyboard and mouse input, gathered in one place. The world reads a plain intent
// object each step (move axes, firing, pointer target), so the screenshot stager and
// the autopilot can drive the exact same controls a player uses.

export function createInput(canvas) {
  const keys = new Set();
  const intent = {
    x: 0,
    y: 0,
    firing: false,
    pointerActive: false,
    pointerX: 0,
    pointerY: 0,
    pressed: false, // one-frame edge: a fresh press (start / restart)
  };
  let pressedQueued = false;
  let mouseDown = false;

  const down = (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') pressedQueued = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  };
  const up = (event) => keys.delete(event.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => keys.clear());

  const toField = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    intent.pointerX = (event.clientX - rect.left - ox) / scale;
    intent.pointerY = (event.clientY - rect.top - oy) / scale;
  };
  canvas.addEventListener('pointermove', (event) => {
    intent.pointerActive = true;
    toField(event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    intent.pointerActive = true;
    toField(event);
    mouseDown = true;
    pressedQueued = true;
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
  });
  canvas.addEventListener('pointerleave', () => {
    intent.pointerActive = false;
  });

  /** Refresh the per-step intent from the held keys; call once per frame. */
  function poll() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0;
    const right = keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0;
    const upKey = keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0;
    const downKey = keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0;
    intent.x = right - left;
    intent.y = downKey - upKey;
    intent.firing = keys.has('Space') || keys.has('KeyJ') || mouseDown;
    intent.pressed = pressedQueued;
    pressedQueued = false;
    return intent;
  }

  return { intent, poll };
}
