// Garden world simulation: bed grid, overnight growth & hazard resolution, particles, and season ledger.

import {
  DAY_DURATION_SECONDS,
  GRID_COLS,
  GRID_ROWS,
  STARTING_GOLD,
} from './config.js';
import {
  advancePlotGrowthForNewDay,
  getCropsForSeason,
  spawnDailyGardenHazards,
} from './crops.js';
import { addSeedToInventory, createGardener, selectGardenerSeed, updateGardenerMovement } from './player.js';
import {
  advanceCalendarDay,
  createSeasonCalendar,
  getSeasonDefinition,
} from './seasons.js';
import { applyToolAtTile } from './tools.js';

export function createSeededRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createInitialBeds(rng) {
  const beds = [];
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      beds.push({
        col,
        row,
        tilled: false,
        watered: false,
        moistureCarry: 0,
        cropId: null,
        progress: 0,
        composted: false,
        hasWeed: false,
        hasPest: false,
        qualityPenalty: 0,
      });
    }
  }

  // Starter tilled beds in the center so the garden feels alive from moment one.
  const starterCoords = [
    [2, 1], [3, 1], [4, 1], [5, 1],
    [2, 2], [3, 2], [4, 2], [5, 2],
  ];
  for (let i = 0; i < starterCoords.length; i += 1) {
    const [c, r] = starterCoords[i];
    const plot = beds[r * GRID_COLS + c];
    plot.tilled = true;
    if (i < 4) {
      plot.cropId = 'sun_radish';
      plot.progress = i < 2 ? 1 : 0;
      plot.watered = i % 2 === 0;
    }
  }
  beds[0 * GRID_COLS + 1].hasWeed = true;
  beds[3 * GRID_COLS + 7].hasWeed = true;
  // Seed a decorative wildflower offset pattern via rng so rng advances deterministically.
  rng();
  return beds;
}

function countAdjacentWeeds(beds, col, row) {
  let count = 0;
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dc === 0 && dr === 0) continue;
      const nc = col + dc;
      const nr = row + dr;
      if (nc >= 0 && nc < GRID_COLS && nr >= 0 && nr < GRID_ROWS) {
        if (beds[nr * GRID_COLS + nc].hasWeed) count += 1;
      }
    }
  }
  return count;
}

export function createGardenWorld(seed = 1, audio = null) {
  const rng = createSeededRng(seed);
  const noopAudio = {
    playHoeSound() {},
    playWaterSplashSound() {},
    playPlantSeedSound() {},
    playHarvestChime() {},
    playWeedClearSound() {},
    playCoinSound() {},
    playDayEndLullaby() {},
    playSeasonFanfare() {},
  };

  const world = {
    seed,
    rng,
    audio: audio ?? noopAudio,
    calendar: createSeasonCalendar(0),
    gardener: createGardener(4, 1),
    beds: createInitialBeds(rng),
    gold: STARTING_GOLD,
    seasonScore: 0,
    totalScore: 0,
    bestSeasonScore: 0,
    totalHarvestCount: 0,
    seasonHarvestCounts: {},
    particles: [],
    floatingTexts: [],
    fireflies: Array.from({ length: 14 }, () => ({
      x: 40 + rng() * 560,
      y: 70 + rng() * 210,
      phase: rng() * Math.PI * 2,
      speed: 0.7 + rng() * 0.9,
    })),
    elapsedTime: 0,
    dayReport: null,
    seasonLedger: null,
    spawnFloatingText(tileX, tileY, text, color = '#ffe066') {
      world.floatingTexts.push({
        tileX,
        tileY,
        text,
        color,
        age: 0,
        duration: 1.15,
      });
    },
    spawnGardenParticles(tileX, tileY, color, count = 6, style = 'burst') {
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / Math.max(1, count) + (world.rng() - 0.5) * 0.6;
        const speed = style === 'splash' ? 0.8 + world.rng() * 1.4 : 0.6 + world.rng() * 1.6;
        world.particles.push({
          tileX,
          tileY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (style === 'splash' ? 1.1 : 0.6),
          color,
          size: style === 'splash' ? 2 : 3,
          age: 0,
          duration: 0.35 + world.rng() * 0.35,
        });
      }
    },
  };

  return world;
}

export function stepGardenWorld(world, dt, moveAxis, isFrozenModal = false) {
  world.elapsedTime += dt;

  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.age += dt;
    p.tileX += p.vx * dt;
    p.tileY += p.vy * dt;
    p.vy += 3.2 * dt;
    if (p.age >= p.duration) world.particles.splice(i, 1);
  }

  for (let i = world.floatingTexts.length - 1; i >= 0; i -= 1) {
    const ft = world.floatingTexts[i];
    ft.age += dt;
    ft.tileY -= 0.45 * dt;
    if (ft.age >= ft.duration) world.floatingTexts.splice(i, 1);
  }

  if (isFrozenModal) return;

  world.calendar.timeOfDay = Math.min(0.96, world.calendar.timeOfDay + dt / DAY_DURATION_SECONDS);

  const arrived = updateGardenerMovement(world.gardener, moveAxis, dt);
  if (arrived && arrived.action === 'tile') {
    applyToolAtTile(world, arrived.col, arrived.row, arrived.smartAssist);
  }
  return arrived;
}

export function endGardenDay(world, openModal = true) {
  const currentSeason = getSeasonDefinition(world.calendar.seasonIndex);
  const weather = world.calendar.weather;

  let grewCount = 0;
  let maturedCount = 0;
  let frostStalled = 0;

  for (const plot of world.beds) {
    const adjWeeds = countAdjacentWeeds(world.beds, plot.col, plot.row);
    const res = advancePlotGrowthForNewDay(plot, currentSeason, weather, adjWeeds, world.rng);
    if (res.grew) grewCount += 1;
    if (res.matured) maturedCount += 1;
    if (res.frostStalled) frostStalled += 1;
  }

  const finishedSeason = currentSeason;
  const finishedDay = world.calendar.day;
  const completedScore = world.seasonScore;
  const completedHarvests = { ...world.seasonHarvestCounts };

  const advanceInfo = advanceCalendarDay(world.calendar, world.rng);
  const hazardInfo = spawnDailyGardenHazards(world.beds, advanceInfo.season, world.rng);

  if (advanceInfo.seasonChanged) {
    world.totalScore += completedScore;
    if (completedScore > world.bestSeasonScore) {
      world.bestSeasonScore = completedScore;
    }

    // Grant seasonal starter seeds so the player can always begin the new season cleanly.
    const nextCrops = getCropsForSeason(advanceInfo.season.key);
    for (const crop of nextCrops) {
      addSeedToInventory(world.gardener, crop.id, 3);
    }
    if (nextCrops.length > 0) {
      selectGardenerSeed(world.gardener, nextCrops[0].id);
    }

    if (openModal) {
      world.seasonLedger = {
        finishedSeason,
        nextSeason: advanceInfo.season,
        seasonScore: completedScore,
        bestSeasonScore: world.bestSeasonScore,
        totalScore: world.totalScore,
        harvestCounts: completedHarvests,
        wateringTier: world.gardener.wateringTier,
        gold: world.gold,
      };
      world.audio.playSeasonFanfare();
    } else {
      world.seasonLedger = null;
    }
    world.seasonScore = 0;
    world.seasonHarvestCounts = {};
  } else {
    world.dayReport = openModal
      ? {
          prevDay: finishedDay,
          newDay: world.calendar.day,
          season: advanceInfo.season,
          weather: advanceInfo.weather,
          grewCount,
          maturedCount,
          frostStalled,
          weedsSpawned: hazardInfo.weedsSpawned,
          pestsSpawned: hazardInfo.pestsSpawned,
        }
      : null;
    if (openModal) {
      world.audio.playDayEndLullaby();
    }
  }

  return advanceInfo;
}

export function advanceToNextSeason(world) {
  world.seasonLedger = null;
}
