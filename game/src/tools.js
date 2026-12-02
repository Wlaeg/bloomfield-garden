// Gardening tools, multi-tile watering patterns, well refilling, harvesting, and market shop actions.

import {
  COMPOST_COST,
  GRID_COLS,
  GRID_ROWS,
  PEST_CLEAR_BONUS_SCORE,
  TOOL_IDS,
  WATERING_CAN_TIERS,
  WEED_CLEAR_BONUS_SCORE,
} from './config.js';
import { getCropDefinition, getCropGrowthStage, isCropInSeason } from './crops.js';
import {
  addHarvestToBasket,
  addSeedToInventory,
  consumeSeedFromInventory,
  selectGardenerSeed,
  triggerToolAnimation,
} from './player.js';
import { getSeasonDefinition, getSeasonDemandBonus } from './seasons.js';

export function getPlotAt(world, col, row) {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return world.beds[row * GRID_COLS + col];
}

export function getWateringTargetTiles(originCol, originRow, facing, tier) {
  const spec = WATERING_CAN_TIERS[tier] ?? WATERING_CAN_TIERS[0];
  const coords = [];

  if (spec.pattern === 'single') {
    coords.push([originCol, originRow]);
  } else if (spec.pattern === 'row3') {
    const dc = facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
    const dr = facing === 'up' ? -1 : facing === 'down' ? 1 : 0;
    if (dc === 0 && dr === 0) {
      coords.push([originCol, originRow], [originCol + 1, originRow], [originCol - 1, originRow]);
    } else {
      for (let i = 0; i < 3; i += 1) {
        coords.push([originCol + dc * i, originRow + dr * i]);
      }
    }
  } else {
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        coords.push([originCol + dc, originRow + dr]);
      }
    }
  }

  return coords.filter(([c, r]) => c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS);
}

export function refillWateringCan(world) {
  const { gardener } = world;
  gardener.waterAmount = gardener.waterCapacity;
  triggerToolAnimation(gardener, 'refill', 7, 0, 0.35);
  world.spawnFloatingText(gardener.x, gardener.y - 0.6, 'Can Refilled!', '#78d4ff');
  world.spawnGardenParticles(gardener.x, gardener.y - 0.2, '#78d4ff', 8, 'splash');
  world.audio.playWaterSplashSound();
  return true;
}

function clearHazardOnPlot(world, plot, col, row) {
  if (plot.hasPest) {
    plot.hasPest = false;
    world.seasonScore += PEST_CLEAR_BONUS_SCORE;
    world.spawnFloatingText(col + 0.5, row + 0.2, `Pest Cleared +${PEST_CLEAR_BONUS_SCORE}`, '#b5f279');
    world.spawnGardenParticles(col + 0.5, row + 0.5, '#9ed963', 7, 'leaf');
    world.audio.playWeedClearSound();
    return true;
  }
  if (plot.hasWeed) {
    plot.hasWeed = false;
    world.seasonScore += WEED_CLEAR_BONUS_SCORE;
    world.spawnFloatingText(col + 0.5, row + 0.2, `Weed +${WEED_CLEAR_BONUS_SCORE} pts`, '#a8e677');
    world.spawnGardenParticles(col + 0.5, row + 0.5, '#68b84b', 7, 'leaf');
    world.audio.playWeedClearSound();
    return true;
  }
  return false;
}

function harvestPlot(world, plot, col, row) {
  const crop = getCropDefinition(plot.cropId);
  if (!crop) return false;
  const stage = getCropGrowthStage(plot);
  if (stage < 4) return false;

  const qualityFactor = Math.max(0.65, 1 - (plot.qualityPenalty ?? 0));
  const demandMultiplier = getSeasonDemandBonus(world.calendar.seasonIndex, crop.id);
  const goldEarned = Math.round(crop.sellValue * qualityFactor * demandMultiplier);
  const scoreEarned = Math.round(crop.scoreValue * qualityFactor * demandMultiplier);

  world.gold += goldEarned;
  world.seasonScore += scoreEarned;
  world.totalHarvestCount += 1;
  world.seasonHarvestCounts[crop.id] = (world.seasonHarvestCounts[crop.id] ?? 0) + 1;
  addHarvestToBasket(world.gardener, crop.id, 1);

  if (crop.regrowDays > 0) {
    plot.progress = Math.max(1, crop.daysToMature - crop.regrowDays);
  } else {
    plot.cropId = null;
    plot.progress = 0;
  }
  plot.qualityPenalty = 0;
  plot.composted = false;

  triggerToolAnimation(world.gardener, 'harvest', col, row, 0.34);
  world.spawnFloatingText(col + 0.5, row + 0.15, `+${goldEarned}g  +${scoreEarned}pts`, '#ffe066');
  world.spawnGardenParticles(col + 0.5, row + 0.45, crop.colors.primary, 10, 'burst');
  world.audio.playHarvestChime();
  return true;
}

export function applyToolAtTile(world, col, row, allowSmartAssist = false) {
  const plot = getPlotAt(world, col, row);
  if (!plot) return false;

  const { gardener } = world;
  const season = getSeasonDefinition(world.calendar.seasonIndex);
  const tool = gardener.selectedTool;

  if (allowSmartAssist) {
    if (plot.hasPest || plot.hasWeed) {
      triggerToolAnimation(gardener, 'gloves', col, row, 0.28);
      return clearHazardOnPlot(world, plot, col, row);
    }
    if (getCropGrowthStage(plot) === 4) {
      return harvestPlot(world, plot, col, row);
    }
  }

  if (tool === TOOL_IDS.GLOVES) {
    if (clearHazardOnPlot(world, plot, col, row)) {
      triggerToolAnimation(gardener, 'gloves', col, row, 0.28);
      return true;
    }
    return false;
  }

  if (tool === TOOL_IDS.HARVEST_BASKET) {
    if (harvestPlot(world, plot, col, row)) return true;
    if (plot.hasPest || plot.hasWeed) {
      triggerToolAnimation(gardener, 'gloves', col, row, 0.28);
      return clearHazardOnPlot(world, plot, col, row);
    }
    return false;
  }

  if (tool === TOOL_IDS.HOE) {
    if (plot.hasWeed) {
      triggerToolAnimation(gardener, 'hoe', col, row, 0.28);
      return clearHazardOnPlot(world, plot, col, row);
    }
    if (!plot.tilled) {
      plot.tilled = true;
      plot.watered = world.calendar.weather.autoWater;
      triggerToolAnimation(gardener, 'hoe', col, row, 0.28);
      world.spawnGardenParticles(col + 0.5, row + 0.55, '#8a5934', 6, 'soil');
      world.audio.playHoeSound();
      return true;
    }
    return false;
  }

  if (tool === TOOL_IDS.SEED_POUCH) {
    if (plot.hasWeed) {
      clearHazardOnPlot(world, plot, col, row);
    }
    if (!plot.tilled) {
      world.spawnFloatingText(col + 0.5, row + 0.2, 'Till soil first!', '#ffd2a6');
      return false;
    }
    if (plot.cropId) return false;
    const cropId = gardener.selectedSeedId;
    if (!isCropInSeason(cropId, season.key)) {
      world.spawnFloatingText(col + 0.5, row + 0.2, 'Wrong season!', '#ff968a');
      return false;
    }
    if (!consumeSeedFromInventory(gardener, cropId)) {
      world.spawnFloatingText(col + 0.5, row + 0.2, 'Out of seeds!', '#ff968a');
      return false;
    }
    plot.cropId = cropId;
    plot.progress = 0;
    plot.qualityPenalty = 0;
    triggerToolAnimation(gardener, 'seed', col, row, 0.26);
    world.spawnGardenParticles(col + 0.5, row + 0.55, '#e8d08e', 5, 'soil');
    world.audio.playPlantSeedSound();
    return true;
  }

  if (tool === TOOL_IDS.WATERING_CAN) {
    if (gardener.waterAmount <= 0) {
      world.spawnFloatingText(col + 0.5, row + 0.2, 'Refill at Well!', '#8cd8ff');
      return false;
    }
    const targets = getWateringTargetTiles(col, row, gardener.facing, gardener.wateringTier);
    let wateredAny = false;
    for (const [tc, tr] of targets) {
      const targetPlot = getPlotAt(world, tc, tr);
      if (targetPlot && targetPlot.tilled) {
        targetPlot.watered = true;
        targetPlot.moistureCarry = 1;
        wateredAny = true;
        world.spawnGardenParticles(tc + 0.5, tr + 0.45, '#5ec4ff', 6, 'splash');
      }
    }
    if (wateredAny) {
      gardener.waterAmount = Math.max(0, gardener.waterAmount - 1);
      triggerToolAnimation(gardener, 'water', col, row, 0.42);
      world.audio.playWaterSplashSound();
      return true;
    }
    world.spawnFloatingText(col + 0.5, row + 0.2, 'Till soil first!', '#ffd2a6');
    return false;
  }

  return false;
}

export function applyCompostToTile(world, col, row) {
  const plot = getPlotAt(world, col, row);
  if (!plot || !plot.tilled || plot.composted || world.gardener.compostCount <= 0) return false;
  world.gardener.compostCount -= 1;
  plot.composted = true;
  world.spawnFloatingText(col + 0.5, row + 0.2, 'Composted 2x!', '#d6f569');
  world.spawnGardenParticles(col + 0.5, row + 0.5, '#b6e649', 6, 'burst');
  return true;
}

export function buySeedPacket(world, cropId, packetSize = 3) {
  const crop = getCropDefinition(cropId);
  if (!crop) return false;
  const totalCost = crop.seedCost * packetSize;
  if (world.gold < totalCost) return false;
  world.gold -= totalCost;
  addSeedToInventory(world.gardener, cropId, packetSize);
  selectGardenerSeed(world.gardener, cropId);
  world.audio.playCoinSound();
  return true;
}

export function buyWateringCanUpgrade(world) {
  const nextTierIndex = world.gardener.wateringTier + 1;
  const nextTier = WATERING_CAN_TIERS[nextTierIndex];
  if (!nextTier || world.gold < nextTier.cost) return false;
  world.gold -= nextTier.cost;
  world.gardener.wateringTier = nextTier.tier;
  world.gardener.waterCapacity = nextTier.capacity;
  world.gardener.waterAmount = nextTier.capacity;
  world.audio.playCoinSound();
  return true;
}

export function buyCompostPacket(world) {
  if (world.gold < COMPOST_COST) return false;
  world.gold -= COMPOST_COST;
  world.gardener.compostCount += 2;
  world.audio.playCoinSound();
  return true;
}

export function sellHarvestBasketItem(world, cropId) {
  const count = world.gardener.harvestBasket[cropId] ?? 0;
  const crop = getCropDefinition(cropId);
  if (count <= 0 || !crop) return false;
  const payout = Math.round(crop.sellValue * 0.65);
  world.gardener.harvestBasket[cropId] = count - 1;
  world.gold += payout;
  world.audio.playCoinSound();
  return true;
}

export function sellAllHarvestBasket(world) {
  let total = 0;
  for (const [cropId, count] of Object.entries(world.gardener.harvestBasket)) {
    if (count <= 0) continue;
    const crop = getCropDefinition(cropId);
    if (!crop) continue;
    total += Math.round(crop.sellValue * 0.65) * count;
    world.gardener.harvestBasket[cropId] = 0;
  }
  if (total > 0) {
    world.gold += total;
    world.audio.playCoinSound();
    return total;
  }
  return 0;
}
