// Authentic screenshot scene staging using real game mechanics and tool calls.

import { TOOL_IDS } from './config.js';
import {
  selectGardenerSeed,
  selectGardenerTool,
} from './player.js';
import {
  applyToolAtTile,
  buySeedPacket,
  buyWateringCanUpgrade,
  refillWateringCan,
} from './tools.js';
import { endGardenDay, stepGardenWorld } from './world.js';

function tillPlantAndWater(world, col, row, cropId, water = true) {
  selectGardenerTool(world.gardener, TOOL_IDS.HOE);
  applyToolAtTile(world, col, row);
  if (cropId) {
    selectGardenerTool(world.gardener, TOOL_IDS.SEED_POUCH);
    selectGardenerSeed(world.gardener, cropId);
    applyToolAtTile(world, col, row);
  }
  if (water) {
    if (world.gardener.waterAmount <= 0) {
      refillWateringCan(world);
    }
    selectGardenerTool(world.gardener, TOOL_IDS.WATERING_CAN);
    applyToolAtTile(world, col, row);
  }
}

function advanceDaysSilently(world, days) {
  for (let d = 0; d < days; d += 1) {
    endGardenDay(world, false);
    for (const plot of world.beds) {
      if (plot.tilled && plot.cropId && d < days - 1) {
        plot.watered = true;
      }
    }
  }
}

function clearTransientPopups(world) {
  world.particles.length = 0;
  world.floatingTexts.length = 0;
}

export function stageScreenshotScene(shotName, world) {
  // Give a clean starting purse from initial garden sale and buy diverse seasonal seeds.
  world.gold += 80;
  buySeedPacket(world, 'sun_radish', 4);
  buySeedPacket(world, 'dewberry', 3);
  buySeedPacket(world, 'copper_carrot', 3);

  if (shotName === '2-watering') {
    // Stage multi-stage crops across beds, upgrade to Copper Can, and capture active 3-tile pour!
    tillPlantAndWater(world, 1, 1, 'dewberry', true);
    tillPlantAndWater(world, 2, 1, 'sun_radish', true);
    tillPlantAndWater(world, 3, 1, 'dewberry', true);
    tillPlantAndWater(world, 5, 1, 'sun_radish', true);
    tillPlantAndWater(world, 6, 1, 'dewberry', true);
    advanceDaysSilently(world, 2);

    // Upgrade to Copper Can (90g) and plant a mixed row (some kept dry for stark contrast).
    world.gold += 110;
    buyWateringCanUpgrade(world);
    tillPlantAndWater(world, 1, 2, 'sun_radish', false);
    tillPlantAndWater(world, 2, 2, 'copper_carrot', false);
    tillPlantAndWater(world, 3, 2, 'sun_radish', false);
    tillPlantAndWater(world, 4, 2, 'dewberry', false);
    tillPlantAndWater(world, 5, 2, 'sun_radish', false);
    tillPlantAndWater(world, 6, 2, 'copper_carrot', false);
    tillPlantAndWater(world, 7, 2, 'sun_radish', false);

    advanceDaysSilently(world, 1);
    for (const plot of world.beds) {
      if (plot.row === 2 && plot.col >= 4) plot.watered = false;
      if (plot.row === 2 && plot.col < 4) plot.watered = true;
    }

    // Add visible weed and beetle for garden maintenance depth.
    world.beds[0 * 9 + 7].tilled = true;
    world.beds[0 * 9 + 7].hasWeed = true;
    world.beds[1 * 9 + 2].hasPest = true;

    clearTransientPopups(world);

    // Position gardener facing right beside (4, 2) and trigger Copper Can 3-tile pour!
    world.gardener.x = 3.5;
    world.gardener.y = 2.52;
    world.gardener.facing = 'right';
    selectGardenerTool(world.gardener, TOOL_IDS.WATERING_CAN);
    applyToolAtTile(world, 4, 2);
    if (world.gardener.actionAnim) {
      world.gardener.actionAnim.elapsed = 0.16;
    }
    stepGardenWorld(world, 0.05, { x: 0, y: 0 }, true);
    world.calendar.timeOfDay = 0.45;
    return { showWelcome: false, shopOpen: false, paused: false };
  }

  if (shotName === '3-harvest') {
    // Harvest Spring crops into basket first, then advance cleanly into Summer Day 5 Golden Dusk.
    tillPlantAndWater(world, 1, 1, 'sun_radish', true);
    tillPlantAndWater(world, 2, 1, 'dewberry', true);
    tillPlantAndWater(world, 6, 1, 'dewberry', true);
    advanceDaysSilently(world, 4);
    selectGardenerTool(world.gardener, TOOL_IDS.HARVEST_BASKET);
    applyToolAtTile(world, 1, 1);
    applyToolAtTile(world, 2, 1);
    applyToolAtTile(world, 3, 1);
    applyToolAtTile(world, 6, 1);

    // Advance to Summer Day 1
    advanceDaysSilently(world, 3);
    world.gold += 600;
    buyWateringCanUpgrade(world);
    buySeedPacket(world, 'honey_tomato', 6);
    buySeedPacket(world, 'amber_sunflower', 6);

    // Clear starter leftovers and weeds so Summer beds showcase lush ripe crops.
    for (const plot of world.beds) {
      plot.cropId = null;
      plot.progress = 0;
      plot.hasWeed = false;
      plot.hasPest = false;
    }

    for (let c = 1; c <= 6; c += 1) {
      tillPlantAndWater(world, c, 1, c % 2 === 0 ? 'amber_sunflower' : 'honey_tomato', true);
      tillPlantAndWater(world, c, 2, c % 2 === 0 ? 'honey_tomato' : 'amber_sunflower', true);
    }
    tillPlantAndWater(world, 2, 3, 'honey_tomato', true);
    tillPlantAndWater(world, 3, 3, 'amber_sunflower', true);
    for (let d = 0; d < 4; d += 1) {
      for (const plot of world.beds) {
        plot.hasWeed = false;
        plot.hasPest = false;
        if (plot.tilled && plot.cropId) plot.watered = true;
      }
      endGardenDay(world, false);
    }

    for (const plot of world.beds) {
      plot.hasPest = false;
    }
    clearTransientPopups(world);

    // Harvest mature Honey Tomato & Amber Sunflower into basket, then harvest one live Sunflower at Golden Dusk!
    selectGardenerTool(world.gardener, TOOL_IDS.HARVEST_BASKET);
    applyToolAtTile(world, 1, 1);
    applyToolAtTile(world, 2, 1);
    clearTransientPopups(world);

    world.gardener.x = 3.55;
    world.gardener.y = 1.65;
    world.gardener.facing = 'right';
    refillWateringCan(world);
    clearTransientPopups(world);
    applyToolAtTile(world, 4, 1);
    stepGardenWorld(world, 0.08, { x: 0, y: 0 }, true);
    world.calendar.timeOfDay = 0.76;
    return { showWelcome: false, shopOpen: false, paused: false };
  }

  if (shotName === '4-season') {
    // Progress through Autumn, harvest multiple crops, and complete Day 7 into Winter Ledger.
    advanceDaysSilently(world, 14); // Autumn Day 1
    world.gold += 200;
    buyWateringCanUpgrade(world);
    buySeedPacket(world, 'cider_pumpkin', 4);
    buySeedPacket(world, 'copper_carrot', 6);
    buySeedPacket(world, 'sun_radish', 4);

    for (let c = 1; c <= 6; c += 1) {
      tillPlantAndWater(world, c, 1, c <= 3 ? 'cider_pumpkin' : 'copper_carrot', true);
      tillPlantAndWater(world, c, 2, c <= 4 ? 'copper_carrot' : 'cider_pumpkin', true);
    }
    advanceDaysSilently(world, 5); // Autumn Day 6
    selectGardenerTool(world.gardener, TOOL_IDS.HARVEST_BASKET);
    for (let c = 1; c <= 6; c += 1) {
      applyToolAtTile(world, c, 1);
      applyToolAtTile(world, c, 2);
    }
    // Leave hardy crops on row 3 so the garden still looks cultivated behind the ledger.
    tillPlantAndWater(world, 2, 3, 'frost_turnip', true);
    tillPlantAndWater(world, 6, 3, 'copper_carrot', true);
    advanceDaysSilently(world, 1); // Autumn Day 7

    refillWateringCan(world);
    clearTransientPopups(world);
    endGardenDay(world, true); // Opens Season Harvest Ledger!
    world.gardener.x = 4.5;
    world.gardener.y = 2.4;
    return { showWelcome: false, shopOpen: false, paused: false };
  }

  // Default: '1-overview' (Cover shot: Spring Day 4 Morning, multi-stage crops + held watering can + full HUD)
  tillPlantAndWater(world, 1, 1, 'sun_radish', true);
  tillPlantAndWater(world, 6, 1, 'dewberry', true);
  tillPlantAndWater(world, 1, 2, 'dewberry', true);
  tillPlantAndWater(world, 6, 2, 'sun_radish', true);
  advanceDaysSilently(world, 2);

  // Harvest two early Sun Radishes so Harvest Basket & Gold/Score are populated, then plant staggered stages.
  selectGardenerTool(world.gardener, TOOL_IDS.HARVEST_BASKET);
  applyToolAtTile(world, 2, 1);
  applyToolAtTile(world, 3, 1);

  tillPlantAndWater(world, 2, 1, 'sun_radish', true);
  tillPlantAndWater(world, 3, 1, 'dewberry', true);
  tillPlantAndWater(world, 7, 1, 'copper_carrot', true);
  advanceDaysSilently(world, 1); // Spring Day 4

  // Add a fresh row of seeded + sprouted plots and keep one dry contrast plot.
  tillPlantAndWater(world, 2, 3, 'sun_radish', false);
  tillPlantAndWater(world, 3, 3, 'copper_carrot', true);
  tillPlantAndWater(world, 4, 3, 'dewberry', true);
  tillPlantAndWater(world, 5, 3, 'sun_radish', false);
  world.beds[0 * 9 + 7].tilled = true;
  world.beds[0 * 9 + 7].hasWeed = true;

  // Refill watering can and clear stale floating popups so cover shot is pristine!
  refillWateringCan(world);
  clearTransientPopups(world);

  world.gardener.x = 4.45;
  world.gardener.y = 2.45;
  world.gardener.facing = 'right';
  selectGardenerTool(world.gardener, TOOL_IDS.WATERING_CAN);
  world.calendar.timeOfDay = 0.28;
  return { showWelcome: false, shopOpen: false, paused: false };
}
