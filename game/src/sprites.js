// Procedural pixel-art sprite atlas for Bloomfield (crops, tools, icons, hazards, scenery).

import { CROP_CATALOG } from './crops.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

function px(ctx, x, y, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawCropStageSprite(crop, stage) {
  const { canvas, ctx } = makeCanvas(28, 28);
  const c = crop.colors;

  if (stage === 0) {
    // Seeded soil specks
    px(ctx, 9, 19, '#e9d399', 2, 2);
    px(ctx, 14, 17, '#d8b774', 2, 2);
    px(ctx, 17, 20, '#e9d399', 2, 2);
    return canvas;
  }

  if (stage === 1) {
    // Twin sprout cotyledons
    px(ctx, 13, 16, '#3b7d31', 2, 6);
    px(ctx, 10, 14, '#7cd459', 3, 2);
    px(ctx, 15, 14, '#8ee668', 3, 2);
    px(ctx, 11, 15, '#59a644', 2, 1);
    px(ctx, 15, 15, '#59a644', 2, 1);
    return canvas;
  }

  if (stage === 2) {
    // Leafy mid-growth
    px(ctx, 13, 12, '#34702c', 2, 10);
    px(ctx, 8, 13, c.leaf, 5, 3);
    px(ctx, 15, 13, c.leaf, 5, 3);
    px(ctx, 10, 10, '#78cf58', 8, 3);
    px(ctx, 9, 16, '#3d8236', 4, 2);
    px(ctx, 15, 16, '#3d8236', 4, 2);
    return canvas;
  }

  if (stage === 3) {
    // Budding / unripe fruit
    px(ctx, 13, 9, '#316a29', 2, 13);
    px(ctx, 7, 13, c.leaf, 6, 3);
    px(ctx, 15, 13, c.leaf, 6, 3);
    px(ctx, 9, 10, '#74cb55', 10, 3);
    px(ctx, 11, 7, '#d9e89b', 6, 4);
    px(ctx, 12, 8, c.secondary, 4, 2);
    return canvas;
  }

  // Stage 4: distinct full-grown silhouette per crop
  if (crop.id === 'sun_radish' || crop.id === 'frost_turnip') {
    px(ctx, 11, 5, c.leaf, 6, 4);
    px(ctx, 8, 7, '#7cd459', 4, 3);
    px(ctx, 16, 7, '#7cd459', 4, 3);
    px(ctx, 9, 11, c.primary, 10, 9);
    px(ctx, 11, 12, c.secondary, 6, 4);
    px(ctx, 11, 20, c.primary, 6, 3);
    px(ctx, 13, 23, '#f7eee2', 2, 2);
  } else if (crop.id === 'copper_carrot') {
    px(ctx, 10, 4, '#6ad152', 8, 5);
    px(ctx, 8, 6, c.leaf, 4, 3);
    px(ctx, 16, 6, c.leaf, 4, 3);
    px(ctx, 10, 10, c.primary, 8, 6);
    px(ctx, 11, 11, c.secondary, 3, 4);
    px(ctx, 11, 16, c.primary, 6, 4);
    px(ctx, 12, 20, '#d86622', 4, 4);
  } else if (crop.id === 'cider_pumpkin') {
    px(ctx, 13, 5, '#467a31', 2, 4);
    px(ctx, 15, 6, '#65a644', 3, 2);
    px(ctx, 5, 10, '#c8521b', 18, 12);
    px(ctx, 7, 9, c.primary, 14, 12);
    px(ctx, 10, 10, c.secondary, 4, 9);
    px(ctx, 15, 11, '#f38c46', 4, 8);
    px(ctx, 12, 20, '#a33f14', 4, 2);
  } else if (crop.id === 'amber_sunflower') {
    px(ctx, 13, 13, '#417d2e', 2, 10);
    px(ctx, 9, 16, c.leaf, 4, 3);
    px(ctx, 15, 15, c.leaf, 4, 3);
    px(ctx, 7, 3, c.primary, 14, 12);
    px(ctx, 9, 2, '#ffe875', 10, 14);
    px(ctx, 10, 5, c.secondary, 8, 8);
    px(ctx, 12, 7, '#a86534', 3, 3);
  } else if (crop.id === 'dewberry' || crop.id === 'honey_tomato') {
    px(ctx, 6, 9, '#2e692c', 16, 12);
    px(ctx, 8, 6, c.leaf, 12, 12);
    px(ctx, 8, 10, c.primary, 4, 4);
    px(ctx, 15, 9, c.primary, 4, 4);
    px(ctx, 11, 15, c.primary, 4, 4);
    px(ctx, 16, 15, c.primary, 4, 4);
    px(ctx, 9, 11, c.secondary, 2, 1);
    px(ctx, 16, 10, c.secondary, 2, 1);
    px(ctx, 12, 16, c.secondary, 2, 1);
  } else {
    // Snowdrop Mint lush aromatic tuft
    px(ctx, 7, 10, '#2d7d74', 14, 11);
    px(ctx, 8, 8, c.leaf, 12, 9);
    px(ctx, 10, 6, c.primary, 8, 5);
    px(ctx, 9, 12, c.secondary, 3, 3);
    px(ctx, 16, 11, c.secondary, 3, 3);
    px(ctx, 13, 7, '#ffffff', 2, 2);
  }

  return canvas;
}

function drawToolIcon(toolId, wateringTier = 0) {
  const { canvas, ctx } = makeCanvas(20, 20);
  if (toolId === 'hoe') {
    px(ctx, 4, 14, '#7a4a2a', 2, 2);
    px(ctx, 6, 12, '#8d5834', 2, 2);
    px(ctx, 8, 10, '#8d5834', 2, 2);
    px(ctx, 10, 8, '#8d5834', 2, 2);
    px(ctx, 11, 5, '#b6c2cc', 6, 3);
    px(ctx, 14, 7, '#dce5ec', 3, 3);
  } else if (toolId === 'watering_can') {
    const body = wateringTier === 2 ? '#f2bd38' : wateringTier === 1 ? '#d4743b' : '#7b9cb3';
    const hi = wateringTier === 2 ? '#ffe98a' : wateringTier === 1 ? '#f6ab6c' : '#b7d4e8';
    const rim = wateringTier === 2 ? '#a87414' : wateringTier === 1 ? '#8c421e' : '#4a6478';
    px(ctx, 5, 7, body, 8, 8);
    px(ctx, 6, 8, hi, 5, 3);
    px(ctx, 5, 14, rim, 8, 2);
    // Handle & spout
    px(ctx, 6, 4, rim, 6, 2);
    px(ctx, 4, 6, rim, 2, 5);
    px(ctx, 13, 10, body, 3, 2);
    px(ctx, 15, 7, hi, 3, 3);
    px(ctx, 17, 11, '#5ec4ff', 2, 2);
  } else if (toolId === 'seed_pouch') {
    px(ctx, 5, 6, '#c79c5e', 10, 10);
    px(ctx, 7, 4, '#a67a40', 6, 2);
    px(ctx, 6, 7, '#e6c385', 8, 3);
    px(ctx, 8, 11, '#59a644', 4, 3);
  } else if (toolId === 'harvest_basket') {
    px(ctx, 4, 9, '#b57b42', 12, 7);
    px(ctx, 5, 10, '#d69f62', 10, 3);
    px(ctx, 6, 5, '#8c5a2b', 8, 4);
    px(ctx, 7, 6, '#e5594b', 3, 3);
    px(ctx, 11, 6, '#f6c445', 3, 3);
  } else if (toolId === 'gloves') {
    px(ctx, 4, 7, '#5fa34b', 5, 8);
    px(ctx, 11, 7, '#5fa34b', 5, 8);
    px(ctx, 5, 5, '#89cf6d', 3, 3);
    px(ctx, 12, 5, '#89cf6d', 3, 3);
    px(ctx, 4, 13, '#d9b578', 5, 2);
    px(ctx, 11, 13, '#d9b578', 5, 2);
  }
  return canvas;
}

function drawWeedSprite() {
  const { canvas, ctx } = makeCanvas(24, 24);
  px(ctx, 6, 14, '#366e26', 12, 5);
  px(ctx, 4, 11, '#4f9937', 4, 6);
  px(ctx, 10, 7, '#64b847', 4, 10);
  px(ctx, 16, 10, '#4f9937', 4, 7);
  px(ctx, 8, 9, '#84d95d', 2, 5);
  px(ctx, 14, 11, '#84d95d', 2, 4);
  return canvas;
}

function drawPestSprite() {
  const { canvas, ctx } = makeCanvas(16, 16);
  px(ctx, 4, 5, '#2b1b16', 8, 7);
  px(ctx, 5, 6, '#df4838', 6, 5);
  px(ctx, 7, 6, '#2b1b16', 2, 5);
  px(ctx, 6, 7, '#2b1b16', 1, 1);
  px(ctx, 9, 8, '#2b1b16', 1, 1);
  px(ctx, 3, 7, '#2b1b16', 1, 3);
  px(ctx, 12, 7, '#2b1b16', 1, 3);
  return canvas;
}

export function buildPixelSpriteAtlas() {
  const crops = {};
  for (const crop of CROP_CATALOG) {
    crops[crop.id] = [0, 1, 2, 3, 4].map((stage) => drawCropStageSprite(crop, stage));
  }

  const tools = {
    hoe: drawToolIcon('hoe'),
    watering_can_0: drawToolIcon('watering_can', 0),
    watering_can_1: drawToolIcon('watering_can', 1),
    watering_can_2: drawToolIcon('watering_can', 2),
    seed_pouch: drawToolIcon('seed_pouch'),
    harvest_basket: drawToolIcon('harvest_basket'),
    gloves: drawToolIcon('gloves'),
  };

  return {
    crops,
    tools,
    weed: drawWeedSprite(),
    pest: drawPestSprite(),
  };
}
