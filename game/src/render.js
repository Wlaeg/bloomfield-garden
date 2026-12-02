// Canvas 2D pixel-art renderer for Bloomfield: world scenery, soil beds, crops, gardener + watering can, HUD, and modals.

import {
  BOTTOM_HUD_HEIGHT,
  BOTTOM_HUD_Y,
  GRID_COLS,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
  GRID_ROWS,
  LANDMARKS,
  PALETTE,
  TILE_HEIGHT,
  TILE_WIDTH,
  TOOL_IDS,
  TOOL_ORDER,
  TOP_HUD_HEIGHT,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  WATERING_CAN_TIERS,
} from './config.js';
import { getCropDefinition, getCropGrowthStage, getCropsForSeason } from './crops.js';
import { getHarvestBasketEntries, getOwnedSeedEntries } from './player.js';
import {
  getDaylightLighting,
  getSeasonDefinition,
  SEASON_LENGTH_DAYS,
  SEASONS,
} from './seasons.js';
import { getWateringTargetTiles } from './tools.js';

function drawPixelPanel(ctx, x, y, w, h, fill = PALETTE.parchment, border = PALETTE.woodDark, inner = PALETTE.woodLight) {
  ctx.fillStyle = border;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = inner;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
}

function drawButton(ctx, rect, label, active = false, accent = '#59a644') {
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = active ? '#ffe8a3' : accent;
  ctx.fillRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);
  ctx.fillStyle = active ? '#3b2416' : '#fff9ea';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawCottageAndScenery(ctx, season, lighting, elapsed) {
  // Meadow background
  ctx.fillStyle = season.grassBase;
  ctx.fillRect(0, TOP_HUD_HEIGHT, VIRTUAL_WIDTH, BOTTOM_HUD_Y - TOP_HUD_HEIGHT);

  // Subtle meadow texture blades & seasonal flowers
  for (let i = 0; i < 42; i += 1) {
    const gx = (i * 97 + 19) % VIRTUAL_WIDTH;
    const gy = TOP_HUD_HEIGHT + 8 + ((i * 53 + 11) % (BOTTOM_HUD_Y - TOP_HUD_HEIGHT - 16));
    if (
      gx > GRID_ORIGIN_X - 10 &&
      gx < GRID_ORIGIN_X + GRID_COLS * TILE_WIDTH + 10 &&
      gy > GRID_ORIGIN_Y - 12 &&
      gy < GRID_ORIGIN_Y + GRID_ROWS * TILE_HEIGHT + 10
    ) {
      continue;
    }
    ctx.fillStyle = season.grassShade;
    ctx.fillRect(gx, gy, 5, 2);
    ctx.fillStyle = season.foliageColors[i % season.foliageColors.length];
    ctx.fillRect(gx + 2, gy - 2, 2, 2);
  }

  // Warm dirt path running along north side of garden beds
  ctx.fillStyle = '#c89b68';
  ctx.fillRect(24, 102, 592, 18);
  ctx.fillStyle = '#b18150';
  ctx.fillRect(24, 118, 592, 3);

  // Timber perimeter fence framing the field
  ctx.fillStyle = season.fenceTint;
  for (let fx = 88; fx <= 548; fx += 24) {
    ctx.fillRect(fx, 120, 4, 8);
    ctx.fillRect(fx, 281, 4, 10);
  }
  ctx.fillRect(88, 284, 464, 3);
  for (let fy = 124; fy <= 284; fy += 24) {
    ctx.fillRect(92, fy, 4, 24);
    ctx.fillRect(544, fy, 4, 24);
  }

  // 1. Cottage (top-left)
  const cot = LANDMARKS.cottage;
  ctx.fillStyle = '#d6c19e';
  ctx.fillRect(cot.x + 8, cot.y + 22, 84, 34);
  ctx.fillStyle = '#8b4d32';
  ctx.fillRect(cot.x + 6, cot.y + 22, 88, 3);
  // Roof
  ctx.fillStyle = '#b44835';
  ctx.fillRect(cot.x + 2, cot.y + 8, 96, 15);
  ctx.fillStyle = '#cc5a45';
  ctx.fillRect(cot.x + 8, cot.y + 4, 84, 6);
  // Chimney + animated smoke puff
  ctx.fillStyle = '#73584c';
  ctx.fillRect(cot.x + 70, cot.y + 1, 10, 12);
  const smokeOffset = Math.floor((elapsed * 6) % 8);
  ctx.fillStyle = 'rgba(245, 242, 236, 0.72)';
  ctx.fillRect(cot.x + 72, cot.y - 3 - Math.floor(smokeOffset / 2), 6, 4);
  // Door & glowing windows
  ctx.fillStyle = '#63381e';
  ctx.fillRect(cot.x + 22, cot.y + 34, 14, 22);
  const winColor = lighting.lanternGlow > 0.35 ? '#ffd466' : '#85b5cc';
  ctx.fillStyle = '#472a18';
  ctx.fillRect(cot.x + 48, cot.y + 31, 30, 14);
  ctx.fillStyle = winColor;
  ctx.fillRect(cot.x + 50, cot.y + 33, 11, 10);
  ctx.fillRect(cot.x + 65, cot.y + 33, 11, 10);
  // Porch label
  ctx.fillStyle = '#2d1c13';
  ctx.fillRect(cot.x + 14, cot.y + 56, 72, 10);
  ctx.fillStyle = '#f8e9c6';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('COTTAGE [N]', cot.x + 19, cot.y + 63);

  // 2. Bloomfield Sign
  const sign = LANDMARKS.sign;
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(sign.x + 12, sign.y + 26, 5, 16);
  ctx.fillRect(sign.x + sign.w - 17, sign.y + 26, 5, 16);
  drawPixelPanel(ctx, sign.x, sign.y + 4, sign.w, 24, '#e5c997', PALETTE.woodDark, '#8a5832');
  ctx.fillStyle = '#3b2112';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BLOOMFIELD', sign.x + sign.w / 2, sign.y + 19);
  ctx.textAlign = 'left';

  // 3. Market Stall (top-center)
  const mkt = LANDMARKS.market;
  ctx.fillStyle = '#6d4428';
  ctx.fillRect(mkt.x + 8, mkt.y + 20, 6, 36);
  ctx.fillRect(mkt.x + mkt.w - 14, mkt.y + 20, 6, 36);
  ctx.fillStyle = '#a66a3d';
  ctx.fillRect(mkt.x + 6, mkt.y + 38, mkt.w - 12, 18);
  // Striped awning
  for (let s = 0; s < 10; s += 1) {
    ctx.fillStyle = s % 2 === 0 ? '#d9534f' : '#faeed4';
    ctx.fillRect(mkt.x + 4 + s * 14, mkt.y + 6, 14, 16);
  }
  ctx.fillStyle = '#2d1c13';
  ctx.fillRect(mkt.x + 28, mkt.y + 43, 96, 11);
  ctx.fillStyle = '#ffe38a';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MARKET STALL [B]', mkt.x + mkt.w / 2, mkt.y + 51);
  ctx.textAlign = 'left';

  // 4. Stone Water Well (top-right)
  const well = LANDMARKS.well;
  ctx.fillStyle = '#6c7680';
  ctx.fillRect(well.x + 14, well.y + 24, 60, 28);
  ctx.fillStyle = '#9aa6b0';
  ctx.fillRect(well.x + 16, well.y + 24, 56, 7);
  ctx.fillStyle = '#3489c7';
  ctx.fillRect(well.x + 22, well.y + 26, 44, 6);
  ctx.fillStyle = '#8ad4ff';
  ctx.fillRect(well.x + 28, well.y + 27, 16, 2);
  // Roof posts & shingles
  ctx.fillStyle = '#694127';
  ctx.fillRect(well.x + 18, well.y + 10, 4, 16);
  ctx.fillRect(well.x + 66, well.y + 10, 4, 16);
  ctx.fillStyle = '#8f4f32';
  ctx.fillRect(well.x + 10, well.y + 4, 68, 9);
  ctx.fillStyle = '#2d1c13';
  ctx.fillRect(well.x + 14, well.y + 53, 60, 10);
  ctx.fillStyle = '#9be2ff';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WELL REFILL', well.x + well.w / 2, well.y + 60);
  ctx.textAlign = 'left';

  // 5. Shipping Crate
  const crate = LANDMARKS.shipping;
  drawPixelPanel(ctx, crate.x + 8, crate.y + 16, 56, 34, '#b87f47', '#4a2c18', '#8a572c');
  ctx.fillStyle = '#f6c445';
  ctx.fillRect(crate.x + 28, crate.y + 28, 16, 8);
  ctx.fillStyle = '#2d1c13';
  ctx.fillRect(crate.x + 10, crate.y + 50, 52, 10);
  ctx.fillStyle = '#ffe596';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SELL CRATE', crate.x + 36, crate.y + 57);
  ctx.textAlign = 'left';
}

function drawGardenBeds(ctx, world, atlas, hoverTile, elapsed) {
  // Timber border around the entire 9x4 bed grid
  const gw = GRID_COLS * TILE_WIDTH;
  const gh = GRID_ROWS * TILE_HEIGHT;
  ctx.fillStyle = '#5e3c23';
  ctx.fillRect(GRID_ORIGIN_X - 5, GRID_ORIGIN_Y - 5, gw + 10, gh + 10);

  for (const plot of world.beds) {
    const tx = GRID_ORIGIN_X + plot.col * TILE_WIDTH;
    const ty = GRID_ORIGIN_Y + plot.row * TILE_HEIGHT;

    if (!plot.tilled) {
      ctx.fillStyle = '#80b653';
      ctx.fillRect(tx, ty, TILE_WIDTH, TILE_HEIGHT);
      ctx.fillStyle = '#6da345';
      ctx.fillRect(tx + 1, ty + 1, TILE_WIDTH - 2, TILE_HEIGHT - 2);
      ctx.fillStyle = '#93c963';
      ctx.fillRect(tx + 8, ty + 9, 4, 2);
      ctx.fillRect(tx + 30, ty + 24, 5, 2);
    } else {
      ctx.fillStyle = plot.watered ? PALETTE.soilWetRim : PALETTE.soilDryRim;
      ctx.fillRect(tx, ty, TILE_WIDTH, TILE_HEIGHT);
      ctx.fillStyle = plot.watered ? PALETTE.soilWet : PALETTE.soilDry;
      ctx.fillRect(tx + 2, ty + 2, TILE_WIDTH - 4, TILE_HEIGHT - 4);
      // Furrow stripes
      ctx.fillStyle = plot.watered ? '#3f2617' : '#905f39';
      for (let fy = ty + 8; fy < ty + TILE_HEIGHT - 6; fy += 8) {
        ctx.fillRect(tx + 5, fy, TILE_WIDTH - 10, 2);
      }
      if (plot.watered) {
        // Moisture sheen droplets
        ctx.fillStyle = '#73c6f5';
        ctx.fillRect(tx + 7, ty + 6, 3, 2);
        ctx.fillRect(tx + TILE_WIDTH - 12, ty + TILE_HEIGHT - 9, 3, 2);
      }
      if (plot.composted) {
        ctx.fillStyle = '#e7cf5c';
        ctx.fillRect(tx + 10, ty + 28, 2, 2);
        ctx.fillRect(tx + 34, ty + 12, 2, 2);
      }
    }

    // Subtle tile outline
    ctx.strokeStyle = 'rgba(35, 23, 18, 0.32)';
    ctx.lineWidth = 1;
    ctx.strokeRect(tx + 0.5, ty + 0.5, TILE_WIDTH - 1, TILE_HEIGHT - 1);

    // Draw crop
    if (plot.cropId) {
      const stage = getCropGrowthStage(plot);
      const sprite = atlas.crops[plot.cropId]?.[stage];
      if (sprite) {
        ctx.drawImage(sprite, tx + Math.floor((TILE_WIDTH - 28) / 2), ty + 4);
      }
      if (stage === 4) {
        const pulse = Math.sin(elapsed * 5 + plot.col + plot.row) > 0;
        ctx.fillStyle = pulse ? '#fff59d' : '#ffd54f';
        ctx.fillRect(tx + TILE_WIDTH - 10, ty + 5, 3, 3);
        ctx.fillRect(tx + 7, ty + 9, 2, 2);
      }
    }

    // Draw weed & pest overlays
    if (plot.hasWeed) {
      ctx.drawImage(atlas.weed, tx + 2, ty + 11);
    }
    if (plot.hasPest) {
      const bob = Math.round(Math.sin(elapsed * 6 + plot.col) * 1.5);
      ctx.drawImage(atlas.pest, tx + TILE_WIDTH - 18, ty + 14 + bob);
    }
  }

  // Hover highlight & multi-tile watering preview
  if (hoverTile) {
    const { gardener } = world;
    const previewTiles =
      gardener.selectedTool === TOOL_IDS.WATERING_CAN
        ? getWateringTargetTiles(hoverTile.col, hoverTile.row, gardener.facing, gardener.wateringTier)
        : [[hoverTile.col, hoverTile.row]];

    for (const [col, row] of previewTiles) {
      const tx = GRID_ORIGIN_X + col * TILE_WIDTH;
      const ty = GRID_ORIGIN_Y + row * TILE_HEIGHT;
      ctx.strokeStyle = gardener.selectedTool === TOOL_IDS.WATERING_CAN ? '#9be2ff' : '#ffe885';
      ctx.lineWidth = 2;
      ctx.strokeRect(tx + 1, ty + 1, TILE_WIDTH - 2, TILE_HEIGHT - 2);
    }
    ctx.lineWidth = 1;
  }
}

function drawGardenerCharacter(ctx, world) {
  const { gardener } = world;
  const pxX = Math.round(GRID_ORIGIN_X + gardener.x * TILE_WIDTH);
  const pxY = Math.round(GRID_ORIGIN_Y + gardener.y * TILE_HEIGHT);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(20, 14, 10, 0.32)';
  ctx.fillRect(pxX - 9, pxY + 5, 18, 5);

  const bob = Math.round(Math.sin(gardener.walkTimer) * 1);
  const topY = pxY - 22 + bob;

  // Boots
  ctx.fillStyle = '#5b341d';
  ctx.fillRect(pxX - 6, topY + 23, 5, 4);
  ctx.fillRect(pxX + 1, topY + 23, 5, 4);

  // Denim overalls & cream shirt
  ctx.fillStyle = '#3b6ca8';
  ctx.fillRect(pxX - 7, topY + 14, 14, 10);
  ctx.fillStyle = '#f5ead6';
  ctx.fillRect(pxX - 7, topY + 11, 14, 4);
  ctx.fillStyle = '#5386c7';
  ctx.fillRect(pxX - 5, topY + 11, 3, 5);
  ctx.fillRect(pxX + 2, topY + 11, 3, 5);

  // Head & face
  ctx.fillStyle = '#f6c89f';
  ctx.fillRect(pxX - 6, topY + 4, 12, 8);
  ctx.fillStyle = '#2d1c13';
  if (gardener.facing === 'left') {
    ctx.fillRect(pxX - 4, topY + 7, 2, 2);
  } else if (gardener.facing === 'right') {
    ctx.fillRect(pxX + 2, topY + 7, 2, 2);
  } else if (gardener.facing !== 'up') {
    ctx.fillRect(pxX - 3, topY + 7, 2, 2);
    ctx.fillRect(pxX + 2, topY + 7, 2, 2);
  }

  // Straw gardening hat with green ribbon
  ctx.fillStyle = '#e5be5a';
  ctx.fillRect(pxX - 10, topY + 3, 20, 3);
  ctx.fillStyle = '#f2d379';
  ctx.fillRect(pxX - 7, topY - 2, 14, 5);
  ctx.fillStyle = '#549641';
  ctx.fillRect(pxX - 7, topY + 1, 14, 2);

  // Prominent held tool in hand (Watering Can clearly visible!)
  const isPouring = gardener.actionAnim && gardener.actionAnim.kind === 'water';
  const dirSign = gardener.facing === 'left' ? -1 : 1;
  const handX = pxX + dirSign * 9;
  const handY = topY + 14;

  if (gardener.selectedTool === TOOL_IDS.WATERING_CAN || isPouring) {
    const tier = gardener.wateringTier;
    const body = tier === 2 ? '#f2bd38' : tier === 1 ? '#d4743b' : '#7b9cb3';
    const hi = tier === 2 ? '#ffe98a' : tier === 1 ? '#f6ab6c' : '#b7d4e8';
    const rim = tier === 2 ? '#9c6812' : tier === 1 ? '#8c421e' : '#4a6478';

    const canX = dirSign > 0 ? handX : handX - 10;
    const canY = isPouring ? handY + 2 : handY;
    // Can handle & body
    ctx.fillStyle = rim;
    ctx.fillRect(canX + 1, canY - 3, 7, 3);
    ctx.fillStyle = body;
    ctx.fillRect(canX, canY, 10, 8);
    ctx.fillStyle = hi;
    ctx.fillRect(canX + 2, canY + 1, 5, 3);
    // Spout pointing forward
    const spoutX = dirSign > 0 ? canX + 10 : canX - 5;
    ctx.fillStyle = hi;
    ctx.fillRect(spoutX, isPouring ? canY + 3 : canY + 1, 5, 3);

    // Animated water arc & splash when pouring!
    if (isPouring) {
      const progress = gardener.actionAnim.elapsed / gardener.actionAnim.duration;
      const streamDir = dirSign;
      const tipX = dirSign > 0 ? spoutX + 5 : spoutX;
      const tipY = canY + 5;
      for (let d = 0; d < 9; d += 1) {
        const t = ((d / 9) + progress * 2) % 1;
        const wx = Math.round(tipX + streamDir * t * 22);
        const wy = Math.round(tipY + t * t * 18);
        ctx.fillStyle = d % 2 === 0 ? '#5ec4ff' : '#c2f0ff';
        ctx.fillRect(wx, wy, 3, 3);
      }
      // Target soil splash ring
      const tCol = gardener.actionAnim.targetCol;
      const tRow = gardener.actionAnim.targetRow;
      const splashX = GRID_ORIGIN_X + tCol * TILE_WIDTH + 14;
      const splashY = GRID_ORIGIN_Y + tRow * TILE_HEIGHT + 20;
      ctx.strokeStyle = '#9be2ff';
      ctx.strokeRect(splashX - Math.round(progress * 6), splashY - Math.round(progress * 3), 20 + Math.round(progress * 12), 10);
    }
  } else if (gardener.selectedTool === TOOL_IDS.HOE) {
    ctx.fillStyle = '#8d5834';
    ctx.fillRect(handX, handY - 6, 2, 13);
    ctx.fillStyle = '#c8d4de';
    ctx.fillRect(handX + (dirSign > 0 ? 0 : -5), handY - 7, 7, 3);
  } else if (gardener.selectedTool === TOOL_IDS.SEED_POUCH) {
    ctx.fillStyle = '#d4a66a';
    ctx.fillRect(handX - 3, handY, 7, 7);
    ctx.fillStyle = '#59a644';
    ctx.fillRect(handX - 1, handY + 2, 3, 3);
  } else if (gardener.selectedTool === TOOL_IDS.HARVEST_BASKET) {
    ctx.fillStyle = '#b57b42';
    ctx.fillRect(handX - 4, handY + 1, 9, 6);
    ctx.fillStyle = '#ef5b5b';
    ctx.fillRect(handX - 2, handY - 1, 3, 3);
    ctx.fillStyle = '#f6c445';
    ctx.fillRect(handX + 1, handY - 1, 3, 3);
  } else {
    ctx.fillStyle = '#68b84b';
    ctx.fillRect(handX - 2, handY + 1, 5, 5);
  }
}

function drawParticlesAndText(ctx, world) {
  for (const p of world.particles) {
    const sx = Math.round(GRID_ORIGIN_X + p.tileX * TILE_WIDTH);
    const sy = Math.round(GRID_ORIGIN_Y + p.tileY * TILE_HEIGHT);
    ctx.fillStyle = p.color;
    ctx.fillRect(sx, sy, p.size, p.size);
  }

  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  for (let i = 0; i < world.floatingTexts.length; i += 1) {
    const ft = world.floatingTexts[i];
    const sx = Math.round(GRID_ORIGIN_X + ft.tileX * TILE_WIDTH);
    const sy = Math.round(GRID_ORIGIN_Y + ft.tileY * TILE_HEIGHT - i * 10);
    ctx.fillStyle = '#1f130d';
    ctx.fillText(ft.text, sx + 1, sy + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, sx, sy);
  }
  ctx.textAlign = 'left';
}

function drawTopCalendarHud(ctx, world, atlas, lighting, uiRegions) {
  const season = getSeasonDefinition(world.calendar.seasonIndex);
  const featuredCrop = getCropDefinition(season.featuredCropId);

  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, TOP_HUD_HEIGHT);
  ctx.fillStyle = '#523421';
  ctx.fillRect(0, 1, VIRTUAL_WIDTH, TOP_HUD_HEIGHT - 3);

  // Left: 4-Season Calendar Strip
  drawPixelPanel(ctx, 4, 3, 286, 40, PALETTE.parchment, PALETTE.woodDark, '#8c5a35');
  for (let i = 0; i < SEASONS.length; i += 1) {
    const s = SEASONS[i];
    const active = i === world.calendar.seasonIndex;
    const bx = 9 + i * 32;
    ctx.fillStyle = active ? s.bannerColor : '#d9c6a3';
    ctx.fillRect(bx, 7, 30, 13);
    if (active) {
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.strokeRect(bx + 0.5, 7.5, 29, 12);
    }
    ctx.fillStyle = active ? '#ffffff' : '#5e4532';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(s.short, bx + 15, 16);
  }
  ctx.textAlign = 'left';

  // Weather + Day Phase badge
  ctx.fillStyle = '#3b2416';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`Y${world.calendar.year} · ${world.calendar.weather.label.toUpperCase()} · ${lighting.phase}`, 142, 16);

  // 7-Day Calendar Grid Boxes
  ctx.fillStyle = '#523421';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('CALENDAR:', 9, 34);
  for (let d = 1; d <= SEASON_LENGTH_DAYS; d += 1) {
    const dx = 56 + (d - 1) * 32;
    const isToday = d === world.calendar.day;
    const isPast = d < world.calendar.day;
    ctx.fillStyle = isToday ? '#ffd54f' : isPast ? '#b8a07c' : '#fff8e8';
    ctx.fillRect(dx, 24, 28, 14);
    ctx.strokeStyle = isToday ? '#b54426' : '#8c6e4b';
    ctx.strokeRect(dx + 0.5, 24.5, 27, 13);
    ctx.fillStyle = isToday ? '#2a160c' : '#4f3824';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`D${d}`, dx + 14, 34);
  }
  ctx.textAlign = 'left';

  // Center: Season Demand Bonus Pill
  drawPixelPanel(ctx, 294, 3, 152, 40, '#f7ecd3', PALETTE.woodDark, '#8c5a35');
  if (featuredCrop && atlas.crops[featuredCrop.id]?.[4]) {
    ctx.drawImage(atlas.crops[featuredCrop.id][4], 298, 9, 26, 26);
  }
  ctx.fillStyle = '#6b3b1e';
  ctx.font = 'bold 7px monospace';
  ctx.fillText(`${season.name.toUpperCase()} DEMAND +40%`, 326, 17);
  ctx.fillStyle = '#2d1c13';
  ctx.font = 'bold 9px monospace';
  ctx.fillText(featuredCrop ? featuredCrop.name : '', 326, 31);

  // Right: Gold, Harvest Score, Mute button
  drawPixelPanel(ctx, 450, 3, 186, 40, '#f7ecd3', PALETTE.woodDark, '#8c5a35');
  ctx.fillStyle = '#9c6210';
  ctx.font = 'bold 9px monospace';
  ctx.fillText(`GOLD: ${world.gold}g`, 458, 17);
  ctx.fillStyle = '#2c6b2f';
  ctx.fillText(`SCORE: ${world.seasonScore}`, 458, 32);

  ctx.fillStyle = '#614632';
  ctx.font = 'bold 7px monospace';
  ctx.fillText(`BEST ${Math.max(world.bestSeasonScore, world.seasonScore)}`, 546, 16);

  const muteBtn = { x: 546, y: 22, w: 82, h: 16 };
  uiRegions.muteBtn = muteBtn;
  drawButton(ctx, muteBtn, world.audio.isMuted() ? 'SOUND: OFF' : 'SOUND [M]', false, '#6e4e35');
}

function drawBottomInventoryHud(ctx, world, atlas, uiRegions) {
  const { gardener } = world;
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(0, BOTTOM_HUD_Y, VIRTUAL_WIDTH, BOTTOM_HUD_HEIGHT);
  ctx.fillStyle = '#523421';
  ctx.fillRect(0, BOTTOM_HUD_Y + 2, VIRTUAL_WIDTH, BOTTOM_HUD_HEIGHT - 2);

  // 1. TOOLS PANEL (including Watering Can + Tank Meter)
  drawPixelPanel(ctx, 4, BOTTOM_HUD_Y + 4, 214, 56, PALETTE.parchment, PALETTE.woodDark, '#8c5a35');
  ctx.fillStyle = '#4f3320';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('TOOLS [1-5]', 10, BOTTOM_HUD_Y + 13);
  const canTier = WATERING_CAN_TIERS[gardener.wateringTier];
  ctx.fillStyle = '#236694';
  ctx.fillText(`${canTier.shortName} CAN ${gardener.waterAmount}/${gardener.waterCapacity}`, 114, BOTTOM_HUD_Y + 13);

  uiRegions.toolSlots = [];
  const toolLabels = ['HOE', 'WATER', 'SEED', 'HARV', 'GLOVE'];
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    const id = TOOL_ORDER[i];
    const sx = 9 + i * 41;
    const sy = BOTTOM_HUD_Y + 17;
    const rect = { x: sx, y: sy, w: 38, h: 38, toolId: id };
    uiRegions.toolSlots.push(rect);

    const active = gardener.selectedTool === id;
    ctx.fillStyle = active ? '#ffd86b' : '#dfcca7';
    ctx.fillRect(sx, sy, 38, 38);
    ctx.strokeStyle = active ? '#b33c20' : '#856745';
    ctx.lineWidth = active ? 2 : 1;
    ctx.strokeRect(sx + 0.5, sy + 0.5, 37, 37);
    ctx.lineWidth = 1;

    const iconKey = id === TOOL_IDS.WATERING_CAN ? `watering_can_${gardener.wateringTier}` : id;
    const icon = atlas.tools[iconKey];
    if (icon) ctx.drawImage(icon, sx + 9, sy + 3);

    ctx.fillStyle = '#2b1b12';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${i + 1}:${toolLabels[i]}`, sx + 19, sy + 34);
    ctx.textAlign = 'left';

    if (id === TOOL_IDS.WATERING_CAN) {
      const ratio = gardener.waterCapacity > 0 ? gardener.waterAmount / gardener.waterCapacity : 0;
      ctx.fillStyle = '#263847';
      ctx.fillRect(sx + 4, sy + 24, 30, 4);
      ctx.fillStyle = '#4cc2ff';
      ctx.fillRect(sx + 4, sy + 24, Math.round(30 * ratio), 4);
    }
  }

  // 2. SEEDS INVENTORY PANEL
  drawPixelPanel(ctx, 222, BOTTOM_HUD_Y + 4, 174, 56, PALETTE.parchment, PALETTE.woodDark, '#8c5a35');
  ctx.fillStyle = '#4f3320';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('SEEDS [Q/CLICK]', 228, BOTTOM_HUD_Y + 13);

  const seedEntries = getOwnedSeedEntries(gardener);
  const season = getSeasonDefinition(world.calendar.seasonIndex);
  const seasonCrops = getCropsForSeason(season.key);
  const displaySeeds = [];
  for (const sc of seasonCrops) {
    displaySeeds.push({ cropId: sc.id, count: gardener.seeds[sc.id] ?? 0 });
  }
  for (const entry of seedEntries) {
    if (!displaySeeds.some((d) => d.cropId === entry.cropId) && displaySeeds.length < 4) {
      displaySeeds.push(entry);
    }
  }

  uiRegions.seedSlots = [];
  for (let i = 0; i < Math.min(4, displaySeeds.length); i += 1) {
    const item = displaySeeds[i];
    const crop = getCropDefinition(item.cropId);
    const sx = 228 + i * 41;
    const sy = BOTTOM_HUD_Y + 17;
    const rect = { x: sx, y: sy, w: 38, h: 38, cropId: item.cropId };
    uiRegions.seedSlots.push(rect);

    const active = gardener.selectedSeedId === item.cropId;
    ctx.fillStyle = active ? '#c9f2a7' : '#dfcca7';
    ctx.fillRect(sx, sy, 38, 38);
    ctx.strokeStyle = active ? '#2d7a2a' : '#856745';
    ctx.lineWidth = active ? 2 : 1;
    ctx.strokeRect(sx + 0.5, sy + 0.5, 37, 37);
    ctx.lineWidth = 1;

    if (crop && atlas.crops[crop.id]?.[4]) {
      ctx.drawImage(atlas.crops[crop.id][4], sx + 7, sy + 1, 24, 24);
    }
    ctx.fillStyle = '#241710';
    ctx.font = 'bold 7px monospace';
    ctx.fillText(`${crop ? crop.daysToMature : 0}d`, sx + 3, sy + 35);
    ctx.textAlign = 'right';
    ctx.fillStyle = item.count > 0 ? '#1b4a1d' : '#a13329';
    ctx.fillText(`x${item.count}`, sx + 35, sy + 35);
    ctx.textAlign = 'left';
  }

  // 3. HARVEST BASKET INVENTORY PANEL
  drawPixelPanel(ctx, 400, BOTTOM_HUD_Y + 4, 152, 56, PALETTE.parchment, PALETTE.woodDark, '#8c5a35');
  const basket = getHarvestBasketEntries(gardener);
  const basketTotal = basket.reduce((acc, item) => acc + item.count, 0);
  ctx.fillStyle = '#4f3320';
  ctx.font = 'bold 7px monospace';
  ctx.fillText(`HARVEST BASKET (${basketTotal})`, 406, BOTTOM_HUD_Y + 13);

  uiRegions.harvestSlots = [];
  if (basket.length === 0) {
    ctx.fillStyle = '#7c6448';
    ctx.font = '7px monospace';
    ctx.fillText('Pick ripe crops!', 418, BOTTOM_HUD_Y + 38);
  } else {
    for (let i = 0; i < Math.min(4, basket.length); i += 1) {
      const item = basket[i];
      const crop = getCropDefinition(item.cropId);
      const sx = 406 + i * 35;
      const sy = BOTTOM_HUD_Y + 17;
      const rect = { x: sx, y: sy, w: 33, h: 38, cropId: item.cropId };
      uiRegions.harvestSlots.push(rect);

      ctx.fillStyle = '#e7d5b2';
      ctx.fillRect(sx, sy, 33, 38);
      ctx.strokeStyle = '#856745';
      ctx.strokeRect(sx + 0.5, sy + 0.5, 32, 37);

      if (crop && atlas.crops[crop.id]?.[4]) {
        ctx.drawImage(atlas.crops[crop.id][4], sx + 4, sy + 2, 24, 24);
      }
      ctx.fillStyle = '#2b1b12';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`x${item.count}`, sx + 16, sy + 35);
      ctx.textAlign = 'left';
    }
  }

  // 4. ACTION BUTTONS (SHOP & END DAY)
  const shopBtn = { x: 556, y: BOTTOM_HUD_Y + 6, w: 80, h: 24 };
  const endDayBtn = { x: 556, y: BOTTOM_HUD_Y + 33, w: 80, h: 25 };
  uiRegions.shopBtn = shopBtn;
  uiRegions.endDayBtn = endDayBtn;
  drawButton(ctx, shopBtn, 'SHOP [B]', false, '#c77c2e');
  drawButton(ctx, endDayBtn, 'END DAY [N]', false, '#4682b4');
}

function drawShopModal(ctx, world, atlas, uiRegions) {
  ctx.fillStyle = 'rgba(20, 13, 9, 0.58)';
  ctx.fillRect(0, TOP_HUD_HEIGHT, VIRTUAL_WIDTH, BOTTOM_HUD_Y - TOP_HUD_HEIGHT);

  const box = { x: 90, y: 60, w: 460, h: 222 };
  drawPixelPanel(ctx, box.x, box.y, box.w, box.h, '#f5e7cb', PALETTE.woodDark, '#8a5832');

  ctx.fillStyle = '#2d1c13';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(`BLOOMFIELD MARKET STALL  ·  GOLD: ${world.gold}g`, box.x + 14, box.y + 20);

  const closeBtn = { x: box.x + box.w - 64, y: box.y + 8, w: 52, h: 16 };
  uiRegions.modalCloseBtn = closeBtn;
  drawButton(ctx, closeBtn, 'CLOSE', false, '#b5493a');

  const season = getSeasonDefinition(world.calendar.seasonIndex);
  const seasonCrops = getCropsForSeason(season.key);

  ctx.fillStyle = '#5c3c24';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`${season.name.toUpperCase()} SEEDS (PACK OF 3)`, box.x + 14, box.y + 39);

  uiRegions.shopButtons = [];
  for (let i = 0; i < seasonCrops.length; i += 1) {
    const crop = seasonCrops[i];
    const rowY = box.y + 46 + i * 44;
    ctx.fillStyle = '#e7d5b2';
    ctx.fillRect(box.x + 14, rowY, 212, 38);
    ctx.strokeStyle = '#997a52';
    ctx.strokeRect(box.x + 14.5, rowY + 0.5, 211, 37);

    if (atlas.crops[crop.id]?.[4]) {
      ctx.drawImage(atlas.crops[crop.id][4], box.x + 18, rowY + 5, 28, 28);
    }
    ctx.fillStyle = '#2a1810';
    ctx.font = 'bold 8px monospace';
    ctx.fillText(crop.name, box.x + 50, rowY + 14);
    ctx.fillStyle = '#5d422c';
    ctx.font = '7px monospace';
    const regrow = crop.regrowDays > 0 ? ` · Regrow ${crop.regrowDays}d` : '';
    ctx.fillText(`${crop.daysToMature}d${regrow} · Sells ${crop.sellValue}g`, box.x + 50, rowY + 26);

    const buyBtn = {
      x: box.x + 158,
      y: rowY + 9,
      w: 62,
      h: 20,
      action: 'buy_seed',
      cropId: crop.id,
    };
    const packCost = crop.seedCost * 3;
    uiRegions.shopButtons.push(buyBtn);
    drawButton(ctx, buyBtn, `BUY ${packCost}g`, false, world.gold >= packCost ? '#4c913f' : '#8d8375');
  }

  // Right column: Watering Can Upgrade, Compost, Sell Harvest Basket
  ctx.fillStyle = '#5c3c24';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('TOOLS & SUPPLIES', box.x + 242, box.y + 39);

  const nextTier = WATERING_CAN_TIERS[world.gardener.wateringTier + 1];
  ctx.fillStyle = '#e7d5b2';
  ctx.fillRect(box.x + 242, box.y + 46, 204, 46);
  ctx.strokeStyle = '#997a52';
  ctx.strokeRect(box.x + 242.5, box.y + 46.5, 203, 45);
  ctx.fillStyle = '#2a1810';
  ctx.font = 'bold 8px monospace';
  if (nextTier) {
    ctx.fillText(`Upgrade: ${nextTier.name}`, box.x + 250, box.y + 62);
    ctx.fillStyle = '#5d422c';
    ctx.font = '7px monospace';
    ctx.fillText(`Cap ${nextTier.capacity} · ${nextTier.pattern === 'row3' ? '3-tile row' : '3x3 area'}`, box.x + 250, box.y + 76);
    const upgBtn = { x: box.x + 372, y: box.y + 58, w: 66, h: 22, action: 'upgrade_can' };
    uiRegions.shopButtons.push(upgBtn);
    drawButton(ctx, upgBtn, `${nextTier.cost}g`, false, world.gold >= nextTier.cost ? '#2e7bb3' : '#8d8375');
  } else {
    ctx.fillText('Golden Can Maxed!', box.x + 250, box.y + 68);
  }

  // Compost row
  ctx.fillStyle = '#e7d5b2';
  ctx.fillRect(box.x + 242, box.y + 98, 204, 40);
  ctx.strokeStyle = '#997a52';
  ctx.strokeRect(box.x + 242.5, box.y + 98.5, 203, 39);
  ctx.fillStyle = '#2a1810';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`Rich Compost x2 (${world.gardener.compostCount} owned)`, box.x + 250, box.y + 114);
  ctx.fillStyle = '#5d422c';
  ctx.font = '7px monospace';
  ctx.fillText('2x daily crop growth', box.x + 250, box.y + 127);
  const compBtn = { x: box.x + 372, y: box.y + 107, w: 66, h: 22, action: 'buy_compost' };
  uiRegions.shopButtons.push(compBtn);
  drawButton(ctx, compBtn, '24g', false, world.gold >= 24 ? '#4c913f' : '#8d8375');

  // Sell Harvest Basket row
  const basket = getHarvestBasketEntries(world.gardener);
  const basketValue = basket.reduce((sum, item) => {
    const c = getCropDefinition(item.cropId);
    return sum + (c ? Math.round(c.sellValue * 0.65) * item.count : 0);
  }, 0);
  ctx.fillStyle = '#e7d5b2';
  ctx.fillRect(box.x + 242, box.y + 144, 204, 58);
  ctx.strokeStyle = '#997a52';
  ctx.strokeRect(box.x + 242.5, box.y + 144.5, 203, 57);
  ctx.fillStyle = '#2a1810';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('HARVEST BASKET BONUS SALE', box.x + 250, box.y + 160);
  ctx.fillStyle = '#5d422c';
  ctx.font = '7px monospace';
  ctx.fillText(`Basket Value: +${basketValue}g`, box.x + 250, box.y + 174);
  const sellBtn = { x: box.x + 250, y: box.y + 180, w: 188, h: 16, action: 'sell_basket' };
  uiRegions.shopButtons.push(sellBtn);
  drawButton(ctx, sellBtn, basketValue > 0 ? `SELL ALL HARVEST (+${basketValue}g)` : 'BASKET EMPTY', false, basketValue > 0 ? '#c97a26' : '#8d8375');
}

function drawDayReportModal(ctx, world, uiRegions) {
  const rep = world.dayReport;
  if (!rep) return;

  ctx.fillStyle = 'rgba(20, 13, 9, 0.5)';
  ctx.fillRect(0, TOP_HUD_HEIGHT, VIRTUAL_WIDTH, BOTTOM_HUD_Y - TOP_HUD_HEIGHT);

  const box = { x: 160, y: 84, w: 320, h: 170 };
  drawPixelPanel(ctx, box.x, box.y, box.w, box.h, '#f6e8cb', PALETTE.woodDark, '#8a5832');

  ctx.fillStyle = '#2d1c13';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${rep.season.name.toUpperCase()} DAY ${rep.newDay} DAWN`, box.x + box.w / 2, box.y + 24);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#4a321f';
  ctx.font = '9px monospace';
  ctx.fillText(`Weather Today: ${rep.weather.label}${rep.weather.autoWater ? ' (Auto-watered!)' : ''}`, box.x + 24, box.y + 52);
  ctx.fillText(`Crops Grown Overnight: ${rep.grewCount}`, box.x + 24, box.y + 70);
  ctx.fillText(`Newly Matured Crops: ${rep.maturedCount}`, box.x + 24, box.y + 88);
  ctx.fillText(`New Weeds / Beetles: ${rep.weedsSpawned} / ${rep.pestsSpawned}`, box.x + 24, box.y + 106);

  const okBtn = { x: box.x + 90, y: box.y + 126, w: 140, h: 24 };
  uiRegions.modalCloseBtn = okBtn;
  drawButton(ctx, okBtn, 'START DAY [SPACE]', false, '#4d943f');
}

function drawSeasonLedgerModal(ctx, world, atlas, uiRegions) {
  const ledger = world.seasonLedger;
  if (!ledger) return;

  ctx.fillStyle = 'rgba(18, 12, 9, 0.54)';
  ctx.fillRect(0, TOP_HUD_HEIGHT, VIRTUAL_WIDTH, BOTTOM_HUD_Y - TOP_HUD_HEIGHT);

  const box = { x: 120, y: 56, w: 400, h: 226 };
  drawPixelPanel(ctx, box.x, box.y, box.w, box.h, '#f7e9cc', PALETTE.woodDark, '#8c5a35');

  // Header ribbon
  ctx.fillStyle = ledger.finishedSeason.bannerColor;
  ctx.fillRect(box.x + 6, box.y + 6, box.w - 12, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${ledger.finishedSeason.name.toUpperCase()} HARVEST LEDGER — SEASON COMPLETE`, box.x + box.w / 2, box.y + 23);

  ctx.fillStyle = '#2d1c13';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`SEASON SCORE: ${ledger.seasonScore} PTS   ·   BEST: ${ledger.bestSeasonScore} PTS`, box.x + box.w / 2, box.y + 52);
  ctx.textAlign = 'left';

  // Breakdown of harvested crops
  ctx.fillStyle = '#5c3c24';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('CROPS HARVESTED THIS SEASON:', box.x + 20, box.y + 72);

  const entries = Object.entries(ledger.harvestCounts).filter(([, c]) => c > 0);
  if (entries.length === 0) {
    ctx.fillStyle = '#73593e';
    ctx.font = '8px monospace';
    ctx.fillText('No crops harvested yet.', box.x + 20, box.y + 92);
  } else {
    for (let i = 0; i < Math.min(4, entries.length); i += 1) {
      const [cropId, count] = entries[i];
      const crop = getCropDefinition(cropId);
      const colX = box.x + 20 + (i % 2) * 182;
      const rowY = box.y + 80 + Math.floor(i / 2) * 34;
      ctx.fillStyle = '#e7d5b2';
      ctx.fillRect(colX, rowY, 174, 28);
      ctx.strokeStyle = '#9b7c54';
      ctx.strokeRect(colX + 0.5, rowY + 0.5, 173, 27);
      if (crop && atlas.crops[crop.id]?.[4]) {
        ctx.drawImage(atlas.crops[crop.id][4], colX + 4, rowY + 2, 24, 24);
      }
      ctx.fillStyle = '#2a1810';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(`${crop ? crop.name : cropId}`, colX + 32, rowY + 13);
      ctx.fillStyle = '#2d6a2d';
      ctx.fillText(`Harvested: x${count}`, colX + 32, rowY + 23);
    }
  }

  // Summary line
  const canSpec = WATERING_CAN_TIERS[ledger.wateringTier];
  ctx.fillStyle = '#47301e';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(`Purse: ${ledger.gold}g  ·  Tool: ${canSpec.name}  ·  Next: ${ledger.nextSeason.name} (+3 starter seeds!)`, box.x + 20, box.y + 168);

  const nextBtn = { x: box.x + 115, y: box.y + 184, w: 170, h: 28 };
  uiRegions.modalCloseBtn = nextBtn;
  drawButton(ctx, nextBtn, `BEGIN ${ledger.nextSeason.name.toUpperCase()} [SPACE]`, false, '#4c913f');
}

function drawWelcomeBanner(ctx, uiRegions) {
  const banner = { x: 118, y: 128, w: 404, h: 126 };
  drawPixelPanel(ctx, banner.x, banner.y, banner.w, banner.h, '#f7e9cc', PALETTE.woodDark, '#8c5a35');
  ctx.fillStyle = '#2d1c13';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WELCOME TO BLOOMFIELD', banner.x + banner.w / 2, banner.y + 24);
  ctx.font = '8px monospace';
  ctx.fillStyle = '#4c3422';
  ctx.fillText('Till soil (1), sow seasonal seeds (3), water daily (2), and harvest (4)!', banner.x + banner.w / 2, banner.y + 44);
  ctx.fillText('Clear weeds & beetles (5) so crops thrive. Refill at Well, shop at [B].', banner.x + banner.w / 2, banner.y + 58);
  ctx.fillText('Achieve the highest Harvest Score across the 7-day season!', banner.x + banner.w / 2, banner.y + 72);
  ctx.textAlign = 'left';

  const startBtn = { x: banner.x + 132, y: banner.y + 88, w: 140, h: 24 };
  uiRegions.welcomeStartBtn = startBtn;
  drawButton(ctx, startBtn, 'START GARDENING', false, '#4c913f');
}

export function createGardenRenderer(canvas, atlas) {
  const buffer = document.createElement('canvas');
  buffer.width = VIRTUAL_WIDTH;
  buffer.height = VIRTUAL_HEIGHT;
  const bctx = buffer.getContext('2d');
  bctx.imageSmoothingEnabled = false;

  const screenCtx = canvas.getContext('2d');
  screenCtx.imageSmoothingEnabled = false;

  const uiRegions = {
    toolSlots: [],
    seedSlots: [],
    harvestSlots: [],
    shopButtons: [],
    shopBtn: null,
    endDayBtn: null,
    muteBtn: null,
    modalCloseBtn: null,
    welcomeStartBtn: null,
  };

  return {
    uiRegions,
    draw(world, uiState) {
      const season = getSeasonDefinition(world.calendar.seasonIndex);
      const lighting = getDaylightLighting(world.calendar.timeOfDay);

      bctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      drawCottageAndScenery(bctx, season, lighting, world.elapsedTime);
      drawGardenBeds(bctx, world, atlas, uiState.hoverTile, world.elapsedTime);
      drawGardenerCharacter(bctx, world);
      drawParticlesAndText(bctx, world);

      // Atmosphere tint over playfield only (leaves HUD crisp)
      bctx.fillStyle = lighting.tint;
      bctx.fillRect(0, TOP_HUD_HEIGHT, VIRTUAL_WIDTH, BOTTOM_HUD_Y - TOP_HUD_HEIGHT);

      if (lighting.lanternGlow > 0.35) {
        // Warm glow halo around cottage porch & lantern
        bctx.fillStyle = `rgba(255, 206, 94, ${(lighting.lanternGlow * 0.22).toFixed(3)})`;
        bctx.fillRect(LANDMARKS.cottage.x + 12, LANDMARKS.cottage.y + 24, 78, 36);
      }

      if (lighting.starsAlpha > 0.15) {
        // Fireflies twinkling across dusk/night garden
        for (const f of world.fireflies) {
          const pulse = 0.4 + 0.6 * Math.abs(Math.sin(world.elapsedTime * f.speed + f.phase));
          const fx = Math.round(f.x + Math.sin(world.elapsedTime + f.phase) * 5);
          const fy = Math.round(f.y + Math.cos(world.elapsedTime * 0.8 + f.phase) * 4);
          bctx.fillStyle = `rgba(255, 240, 128, ${(pulse * lighting.starsAlpha).toFixed(3)})`;
          bctx.fillRect(fx, fy, 2, 2);
        }
      }

      // Draw crisp HUD layers above atmosphere tint
      drawTopCalendarHud(bctx, world, atlas, lighting, uiRegions);
      drawBottomInventoryHud(bctx, world, atlas, uiRegions);

      // Draw active modal overlays
      uiRegions.modalCloseBtn = null;
      uiRegions.shopButtons = [];
      uiRegions.welcomeStartBtn = null;

      if (uiState.showWelcome) {
        drawWelcomeBanner(bctx, uiRegions);
      } else if (uiState.shopOpen) {
        drawShopModal(bctx, world, atlas, uiRegions);
      } else if (world.seasonLedger) {
        drawSeasonLedgerModal(bctx, world, atlas, uiRegions);
      } else if (world.dayReport) {
        drawDayReportModal(bctx, world, uiRegions);
      } else if (uiState.paused) {
        ctxPauseBanner(bctx);
      }

      screenCtx.imageSmoothingEnabled = false;
      screenCtx.clearRect(0, 0, canvas.width, canvas.height);
      screenCtx.drawImage(buffer, 0, 0, canvas.width, canvas.height);
    },
  };
}

function ctxPauseBanner(ctx) {
  drawPixelPanel(ctx, 220, 142, 200, 56, '#f7e9cc', PALETTE.woodDark, '#8c5a35');
  ctx.fillStyle = '#2d1c13';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED [P]', 320, 168);
  ctx.font = '8px monospace';
  ctx.fillText('Press P or Space to resume', 320, 184);
  ctx.textAlign = 'left';
}
