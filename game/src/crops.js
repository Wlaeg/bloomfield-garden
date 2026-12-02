// Original seasonal crop catalog, 5-stage growth progression, moisture carryover, and garden hazards.

export const CROP_CATALOG = [
  {
    id: 'sun_radish',
    name: 'Sun Radish',
    shortName: 'Radish',
    seasons: ['spring', 'autumn'],
    seedCost: 10,
    sellValue: 26,
    scoreValue: 55,
    daysToMature: 2,
    regrowDays: 0,
    frostHardy: false,
    colors: { primary: '#ef5b5b', secondary: '#ff9b85', leaf: '#53a548' },
  },
  {
    id: 'dewberry',
    name: 'Dewberry',
    shortName: 'Dewberry',
    seasons: ['spring', 'summer'],
    seedCost: 24,
    sellValue: 34,
    scoreValue: 90,
    daysToMature: 4,
    regrowDays: 2,
    frostHardy: false,
    colors: { primary: '#4a7be0', secondary: '#9ed2ff', leaf: '#3d8b46' },
  },
  {
    id: 'honey_tomato',
    name: 'Honey Tomato',
    shortName: 'Tomato',
    seasons: ['summer', 'spring'],
    seedCost: 22,
    sellValue: 36,
    scoreValue: 95,
    daysToMature: 3,
    regrowDays: 2,
    frostHardy: false,
    colors: { primary: '#f59e2d', secondary: '#ffd166', leaf: '#48933e' },
  },
  {
    id: 'amber_sunflower',
    name: 'Amber Sunflower',
    shortName: 'Sunflwr',
    seasons: ['summer', 'autumn'],
    seedCost: 28,
    sellValue: 74,
    scoreValue: 165,
    daysToMature: 4,
    regrowDays: 0,
    frostHardy: false,
    colors: { primary: '#f7c531', secondary: '#7a441f', leaf: '#5ca342' },
  },
  {
    id: 'cider_pumpkin',
    name: 'Cider Pumpkin',
    shortName: 'Pumpkin',
    seasons: ['autumn'],
    seedCost: 34,
    sellValue: 108,
    scoreValue: 240,
    daysToMature: 5,
    regrowDays: 0,
    frostHardy: true,
    colors: { primary: '#e36a2c', secondary: '#ffb36b', leaf: '#57853a' },
  },
  {
    id: 'copper_carrot',
    name: 'Copper Carrot',
    shortName: 'Carrot',
    seasons: ['autumn', 'spring'],
    seedCost: 12,
    sellValue: 30,
    scoreValue: 65,
    daysToMature: 2,
    regrowDays: 0,
    frostHardy: true,
    colors: { primary: '#ed7d31', secondary: '#ffc078', leaf: '#4c9f44' },
  },
  {
    id: 'frost_turnip',
    name: 'Frost Turnip',
    shortName: 'Turnip',
    seasons: ['winter', 'autumn'],
    seedCost: 16,
    sellValue: 48,
    scoreValue: 120,
    daysToMature: 3,
    regrowDays: 0,
    frostHardy: true,
    colors: { primary: '#b589d6', secondary: '#f2f7ff', leaf: '#5b9ea6' },
  },
  {
    id: 'snowdrop_mint',
    name: 'Snowdrop Mint',
    shortName: 'Mint',
    seasons: ['winter', 'spring'],
    seedCost: 14,
    sellValue: 38,
    scoreValue: 85,
    daysToMature: 2,
    regrowDays: 0,
    frostHardy: true,
    colors: { primary: '#7be0d6', secondary: '#eefaff', leaf: '#43a094' },
  },
];

const CROP_BY_ID = new Map(CROP_CATALOG.map((crop) => [crop.id, crop]));

export function getCropDefinition(cropId) {
  return CROP_BY_ID.get(cropId) ?? null;
}

export function getCropsForSeason(seasonKey) {
  return CROP_CATALOG.filter((crop) => crop.seasons.includes(seasonKey));
}

export function isCropInSeason(cropId, seasonKey) {
  const crop = getCropDefinition(cropId);
  return crop !== null && crop.seasons.includes(seasonKey);
}

/**
 * Computes 5 distinct visual stages:
 * 0 = freshly seeded, 1 = sprout, 2 = leafy, 3 = budding, 4 = mature & harvestable.
 */
export function getCropGrowthStage(plot) {
  if (!plot || !plot.cropId) return -1;
  const crop = getCropDefinition(plot.cropId);
  if (!crop) return -1;
  if (plot.progress >= crop.daysToMature) return 4;
  if (plot.progress <= 0) return 0;
  const ratio = plot.progress / crop.daysToMature;
  if (ratio < 0.34) return 1;
  if (ratio < 0.67) return 2;
  return 3;
}

export function advancePlotGrowthForNewDay(plot, season, weather, adjacentWeedCount, rng) {
  const summary = { grew: false, matured: false, frostStalled: false, pestDamaged: false };

  if (weather.autoWater && plot.tilled) {
    plot.watered = true;
    plot.moistureCarry = Math.max(plot.moistureCarry, 1);
  }

  if (!plot.tilled) {
    return summary;
  }

  if (plot.cropId) {
    const crop = getCropDefinition(plot.cropId);
    if (crop) {
      const inSeason = crop.seasons.includes(season.key);
      const frozen = weather.frost && !crop.frostHardy && !plot.composted;
      if (frozen) {
        summary.frostStalled = true;
      } else if (plot.watered && inSeason) {
        let step = plot.composted ? 2 : 1;
        if (plot.hasWeed || adjacentWeedCount > 0) {
          step = Math.max(0.5, step - 0.5);
        }
        const beforeMature = plot.progress >= crop.daysToMature;
        plot.progress = Math.min(crop.daysToMature, plot.progress + step);
        summary.grew = true;
        if (!beforeMature && plot.progress >= crop.daysToMature) {
          summary.matured = true;
        }
      }
      if (plot.hasPest) {
        plot.qualityPenalty = Math.min(0.35, (plot.qualityPenalty ?? 0) + 0.15);
        summary.pestDamaged = true;
      }
    }
  }

  // Moisture carries over partially unless hot evaporation or weed drain dries the tile.
  if (plot.watered) {
    const drainBias = (plot.hasWeed ? 0.25 : 0) + adjacentWeedCount * 0.12;
    const dryRoll = rng();
    if (dryRoll < season.evaporationChance + drainBias && !weather.autoWater) {
      plot.watered = false;
      plot.moistureCarry = 0;
    } else {
      plot.moistureCarry = 1;
    }
  }

  return summary;
}

export function spawnDailyGardenHazards(beds, season, rng) {
  let weedsSpawned = 0;
  let pestsSpawned = 0;
  const maxWeeds = 4;
  const maxPests = 3;

  let currentWeeds = beds.filter((b) => b.hasWeed).length;
  let currentPests = beds.filter((b) => b.hasPest).length;

  for (const plot of beds) {
    if (currentWeeds < maxWeeds && !plot.cropId && !plot.hasWeed && rng() < (plot.tilled ? 0.05 : 0.11)) {
      plot.hasWeed = true;
      currentWeeds += 1;
      weedsSpawned += 1;
    }
    if (
      currentPests < maxPests &&
      plot.cropId &&
      !plot.hasPest &&
      season.key !== 'winter' &&
      rng() < 0.07
    ) {
      plot.hasPest = true;
      currentPests += 1;
      pestsSpawned += 1;
    }
  }

  return { weedsSpawned, pestsSpawned };
}
