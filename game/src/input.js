// Keyboard and mouse: click a plot to use the tool, click the toolbar to
// switch tools and seeds, keys 1-5 pick tools, Q/W/E/R pick seeds, Space
// ends the day, P pauses, Enter starts.
import { COLS, ROWS, PLOT, TOOLS, CROP_IDS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_BUY = 8;

export function createInput(canvas) {
  let actions = 0;
  let click = null;
  let hover = { x: -1, y: -1 };
  const keys = new Set();

  function toLocal(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    click = toLocal(event);
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointermove', (event) => { hover = toLocal(event); });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ' || event.key === 'Enter') { actions |= ACTION_CONFIRM; event.preventDefault(); }
    if (event.key.toLowerCase() === 'p') actions |= ACTION_PAUSE;
    if (event.key === ' ') actions |= ACTION_END_DAY;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function takeClick() {
    const taken = click;
    click = null;
    return taken;
  }

  /** Which plot (0-23) a point falls on, or -1. */
  function plotAt(x, y) {
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const px = PLOT.x0 + col * (PLOT.w + PLOT.gapX);
        const py = PLOT.y0 + row * (PLOT.h + PLOT.gapY);
        if (x >= px && x < px + PLOT.w && y >= py && y < py + PLOT.h) return row * COLS + col;
      }
    }
    return -1;
  }

  function toolKey() {
    for (let i = 0; i < TOOLS.length; i += 1) {
      if (keys.has(String(i + 1))) return TOOLS[i];
    }
    return null;
  }

  function seedKey() {
    const seedKeys = ['q', 'w', 'e', 'r'];
    for (let i = 0; i < CROP_IDS.length; i += 1) {
      if (keys.has(seedKeys[i])) return CROP_IDS[i];
    }
    return null;
  }

  return { takeActions, takeClick, hover: () => hover, plotAt, toolKey, seedKey };
}
