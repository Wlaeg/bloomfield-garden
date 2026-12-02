// Gardener character state, movement, held tool animations, watering tank, and seed/harvest inventories.

import { GRID_COLS, GRID_ROWS, TOOL_IDS, WATERING_CAN_TIERS } from './config.js';
import { getCropDefinition } from './crops.js';

export function createGardener(startCol = 4, startRow = 1) {
  return {
    col: startCol,
    row: startRow,
    x: startCol + 0.5,
    y: startRow + 0.5,
    facing: 'down',
    selectedTool: TOOL_IDS.WATERING_CAN,
    selectedSeedId: 'sun_radish',
    wateringTier: 0,
    waterAmount: WATERING_CAN_TIERS[0].capacity,
    waterCapacity: WATERING_CAN_TIERS[0].capacity,
    compostCount: 1,
    seeds: {
      sun_radish: 6,
      dewberry: 3,
      copper_carrot: 2,
    },
    harvestBasket: {},
    walkSpeed: 5.2,
    walkTimer: 0,
    actionAnim: null,
    pendingTarget: null,
  };
}

export function selectGardenerTool(gardener, toolId) {
  gardener.selectedTool = toolId;
}

export function selectGardenerSeed(gardener, cropId) {
  if (getCropDefinition(cropId)) {
    gardener.selectedSeedId = cropId;
  }
}

export function addSeedToInventory(gardener, cropId, count) {
  if (count <= 0) return;
  gardener.seeds[cropId] = (gardener.seeds[cropId] ?? 0) + count;
}

export function consumeSeedFromInventory(gardener, cropId) {
  const owned = gardener.seeds[cropId] ?? 0;
  if (owned <= 0) return false;
  gardener.seeds[cropId] = owned - 1;
  return true;
}

export function addHarvestToBasket(gardener, cropId, count = 1) {
  if (count <= 0) return;
  gardener.harvestBasket[cropId] = (gardener.harvestBasket[cropId] ?? 0) + count;
}

export function getOwnedSeedEntries(gardener) {
  return Object.entries(gardener.seeds)
    .filter(([, count]) => count > 0)
    .map(([cropId, count]) => ({ cropId, count }));
}

export function getHarvestBasketEntries(gardener) {
  return Object.entries(gardener.harvestBasket)
    .filter(([, count]) => count > 0)
    .map(([cropId, count]) => ({ cropId, count }));
}

export function triggerToolAnimation(gardener, kind, targetCol, targetRow, duration = 0.32) {
  const dx = targetCol + 0.5 - gardener.x;
  const dy = targetRow + 0.5 - gardener.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    if (Math.abs(dx) > 0.05) gardener.facing = dx > 0 ? 'right' : 'left';
  } else if (Math.abs(dy) > 0.05) {
    gardener.facing = dy > 0 ? 'down' : 'up';
  }

  gardener.actionAnim = {
    kind,
    targetCol,
    targetRow,
    elapsed: 0,
    duration,
  };
}

export function updateGardenerMovement(gardener, moveAxis, dt) {
  if (gardener.actionAnim) {
    gardener.actionAnim.elapsed += dt;
    if (gardener.actionAnim.elapsed >= gardener.actionAnim.duration) {
      gardener.actionAnim = null;
    }
  }

  let vx = moveAxis.x;
  let vy = moveAxis.y;

  if (vx !== 0 || vy !== 0) {
    gardener.pendingTarget = null;
  } else if (gardener.pendingTarget) {
    const tx = gardener.pendingTarget.x;
    const ty = gardener.pendingTarget.y;
    const dx = tx - gardener.x;
    const dy = ty - gardener.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.14) {
      gardener.x = tx;
      gardener.y = ty;
      const done = gardener.pendingTarget;
      gardener.pendingTarget = null;
      gardener.col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(gardener.x)));
      gardener.row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(gardener.y)));
      return done;
    }
    vx = dx / dist;
    vy = dy / dist;
  }

  if (vx !== 0 || vy !== 0) {
    const mag = Math.hypot(vx, vy);
    const nx = (vx / mag) * gardener.walkSpeed * dt;
    const ny = (vy / mag) * gardener.walkSpeed * dt;
    gardener.x = Math.max(0.25, Math.min(GRID_COLS - 0.25, gardener.x + nx));
    gardener.y = Math.max(-0.35, Math.min(GRID_ROWS - 0.2, gardener.y + ny));
    gardener.walkTimer += dt * 8;

    if (Math.abs(vx) >= Math.abs(vy)) {
      gardener.facing = vx > 0 ? 'right' : 'left';
    } else {
      gardener.facing = vy > 0 ? 'down' : 'up';
    }
  }

  gardener.col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(gardener.x)));
  gardener.row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(gardener.y)));
  return null;
}
