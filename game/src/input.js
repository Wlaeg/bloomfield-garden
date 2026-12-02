// Keyboard and mouse input controller translating browser events into Bloomfield virtual coordinates.

import {
  GRID_COLS,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
  GRID_ROWS,
  TILE_HEIGHT,
  TILE_WIDTH,
  TOOL_ORDER,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
} from './config.js';

export function createGardenInput(canvas) {
  const heldKeys = new Set();
  const keyQueue = [];
  const clickQueue = [];
  let hoverTile = null;
  let pointerVirtual = { x: -1, y: -1 };

  function toVirtualCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: -1, y: -1 };
    const x = ((clientX - rect.left) / rect.width) * VIRTUAL_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * VIRTUAL_HEIGHT;
    return { x, y };
  }

  function tileAtVirtual(vx, vy) {
    const col = Math.floor((vx - GRID_ORIGIN_X) / TILE_WIDTH);
    const row = Math.floor((vy - GRID_ORIGIN_Y) / TILE_HEIGHT);
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
    return { col, row };
  }

  function onKeyDown(ev) {
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(ev.key)) {
      ev.preventDefault();
    }
    heldKeys.add(key);
    if (!ev.repeat) {
      keyQueue.push(key);
    }
  }

  function onKeyUp(ev) {
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    heldKeys.delete(key);
  }

  function onPointerMove(ev) {
    pointerVirtual = toVirtualCoords(ev.clientX, ev.clientY);
    hoverTile = tileAtVirtual(pointerVirtual.x, pointerVirtual.y);
  }

  function onPointerDown(ev) {
    if (ev.button !== 0) return;
    const pt = toVirtualCoords(ev.clientX, ev.clientY);
    pointerVirtual = pt;
    hoverTile = tileAtVirtual(pt.x, pt.y);
    clickQueue.push({ x: pt.x, y: pt.y, tile: hoverTile });
  }

  function onBlur() {
    heldKeys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    getMoveAxis() {
      let x = 0;
      let y = 0;
      if (heldKeys.has('a') || heldKeys.has('ArrowLeft')) x -= 1;
      if (heldKeys.has('d') || heldKeys.has('ArrowRight')) x += 1;
      if (heldKeys.has('w') || heldKeys.has('ArrowUp')) y -= 1;
      if (heldKeys.has('s') || heldKeys.has('ArrowDown')) y += 1;
      return { x, y };
    },
    drainKeys() {
      return keyQueue.splice(0, keyQueue.length);
    },
    drainClicks() {
      return clickQueue.splice(0, clickQueue.length);
    },
    getHoverTile() {
      return hoverTile;
    },
    getPointerVirtual() {
      return pointerVirtual;
    },
    toolIndexFromKey(key) {
      const idx = Number.parseInt(key, 10) - 1;
      return idx >= 0 && idx < TOOL_ORDER.length ? TOOL_ORDER[idx] : null;
    },
  };
}
