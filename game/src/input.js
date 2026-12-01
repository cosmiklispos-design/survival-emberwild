// Keyboard + mouse, read once per frame. WASD / arrows move, E gathers, 1 eats
// a berry, 2 builds a campfire, 3 builds a shelter, Space / click confirms,
// P pauses. Clicking a nearby resource gathers it; clicking anywhere else on
// the title or game-over screen starts (or restarts) the game.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GATHER = 4;
export const ACTION_EAT = 8;
export const ACTION_FIRE = 16;
export const ACTION_SHELTER = 32;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;
  let mouse = { x: 0, y: 0 };

  const down = (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ' || key === 'Enter') actions |= ACTION_CONFIRM;
    if (key === 'p' || key === 'Escape') actions |= ACTION_PAUSE;
    if (key === 'e') actions |= ACTION_GATHER;
    if (key === '1') actions |= ACTION_EAT;
    if (key === '2') actions |= ACTION_FIRE;
    if (key === '3') actions |= ACTION_SHELTER;
  };
  const up = (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.delete(key);
  };
  const pointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    click = { x: mouse.x, y: mouse.y };
    actions |= ACTION_CONFIRM;
  };
  const move = (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointerdown', pointer);
  canvas.addEventListener('pointermove', move);
  window.addEventListener('blur', () => keys.clear());

  function direction() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) x += 1;
    if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  return {
    direction,
    gatherHeld() {
      return keys.has('e');
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    mouse() {
      return mouse;
    },
  };
}
