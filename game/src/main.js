// Bootloader, fixed-timestep game loop, HUD click dispatch, and ?shot= screenshot mode for Bloomfield.

import { createGardenAudio } from './audio.js';
import {
  BEST_SCORE_STORAGE_KEY,
  FIXED_STEP,
  LANDMARKS,
  TOOL_IDS,
} from './config.js';
import { getCropsForSeason } from './crops.js';
import { createGardenInput } from './input.js';
import {
  getOwnedSeedEntries,
  selectGardenerSeed,
  selectGardenerTool,
} from './player.js';
import { createGardenRenderer } from './render.js';
import { getSeasonDefinition } from './seasons.js';
import { stageScreenshotScene } from './shots.js';
import { buildPixelSpriteAtlas } from './sprites.js';
import {
  applyCompostToTile,
  applyToolAtTile,
  buyCompostPacket,
  buySeedPacket,
  buyWateringCanUpgrade,
  refillWateringCan,
  sellAllHarvestBasket,
} from './tools.js';
import {
  advanceToNextSeason,
  createGardenWorld,
  endGardenDay,
  stepGardenWorld,
} from './world.js';

const MAX_FRAME_SECONDS = 0.25;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const parsedSeed = Number.parseInt(params.get('seed') ?? '', 10);
const worldSeed = Number.isInteger(parsedSeed) ? parsedSeed : 42;

const canvas = document.getElementById('garden-canvas');
const statusEl = document.getElementById('garden-status');
const audio = createGardenAudio();
const atlas = buildPixelSpriteAtlas();
const renderer = createGardenRenderer(canvas, atlas);

function loadBestScore() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_SCORE_STORAGE_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage errors in private browsing contexts.
  }
}

function pointInRect(pt, rect) {
  return rect && pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
}

function announceStatus(message) {
  if (statusEl) statusEl.textContent = message;
}

function runScreenshotMode(name) {
  const world = createGardenWorld(worldSeed, audio);
  const uiState = stageScreenshotScene(name, world);
  uiState.hoverTile = null;

  let painted = 0;
  function paintFrame() {
    renderer.draw(world, uiState);
    painted += 1;
    if (painted < 2) {
      requestAnimationFrame(paintFrame);
    } else {
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paintFrame);
}

function runInteractiveGame() {
  let world = createGardenWorld(worldSeed, audio);
  world.bestSeasonScore = loadBestScore();

  const input = createGardenInput(canvas);
  const uiState = {
    showWelcome: true,
    shopOpen: false,
    paused: false,
    hoverTile: null,
  };

  function cycleSelectedSeed() {
    const season = getSeasonDefinition(world.calendar.seasonIndex);
    const seasonIds = getCropsForSeason(season.key).map((c) => c.id);
    const ownedIds = getOwnedSeedEntries(world.gardener).map((e) => e.cropId);
    const pool = [...new Set([...seasonIds, ...ownedIds])];
    if (pool.length === 0) return;
    const idx = pool.indexOf(world.gardener.selectedSeedId);
    const next = pool[(idx + 1) % pool.length];
    selectGardenerSeed(world.gardener, next);
    announceStatus(`Selected seed: ${next}`);
  }

  function handleDayAdvance() {
    endGardenDay(world, true);
    const top = Math.max(world.bestSeasonScore, world.seasonScore);
    if (top > loadBestScore()) saveBestScore(top);
    announceStatus(`Day ${world.calendar.day} of ${getSeasonDefinition(world.calendar.seasonIndex).name}`);
  }

  function handleWorldClick(click) {
    const { uiRegions } = renderer;

    if (uiState.showWelcome) {
      if (pointInRect(click, uiRegions.welcomeStartBtn) || click.y > 0) {
        uiState.showWelcome = false;
        announceStatus('Gardening started.');
      }
      return;
    }

    if (world.seasonLedger) {
      if (pointInRect(click, uiRegions.modalCloseBtn)) {
        advanceToNextSeason(world);
      }
      return;
    }

    if (world.dayReport) {
      if (pointInRect(click, uiRegions.modalCloseBtn)) {
        world.dayReport = null;
      }
      return;
    }

    if (pointInRect(click, uiRegions.muteBtn)) {
      audio.toggleMute();
      return;
    }

    if (uiState.shopOpen) {
      if (pointInRect(click, uiRegions.modalCloseBtn)) {
        uiState.shopOpen = false;
        return;
      }
      for (const btn of uiRegions.shopButtons) {
        if (!pointInRect(click, btn)) continue;
        if (btn.action === 'buy_seed') buySeedPacket(world, btn.cropId, 3);
        else if (btn.action === 'upgrade_can') buyWateringCanUpgrade(world);
        else if (btn.action === 'buy_compost') buyCompostPacket(world);
        else if (btn.action === 'sell_basket') sellAllHarvestBasket(world);
        return;
      }
      return;
    }

    if (pointInRect(click, uiRegions.shopBtn)) {
      uiState.shopOpen = true;
      return;
    }

    if (pointInRect(click, uiRegions.endDayBtn)) {
      handleDayAdvance();
      return;
    }

    for (const slot of uiRegions.toolSlots) {
      if (pointInRect(click, slot)) {
        selectGardenerTool(world.gardener, slot.toolId);
        return;
      }
    }

    for (const slot of uiRegions.seedSlots) {
      if (pointInRect(click, slot)) {
        selectGardenerSeed(world.gardener, slot.cropId);
        selectGardenerTool(world.gardener, TOOL_IDS.SEED_POUCH);
        return;
      }
    }

    if (pointInRect(click, LANDMARKS.well)) {
      refillWateringCan(world);
      return;
    }
    if (pointInRect(click, LANDMARKS.market)) {
      uiState.shopOpen = true;
      return;
    }
    if (pointInRect(click, LANDMARKS.cottage)) {
      handleDayAdvance();
      return;
    }
    if (pointInRect(click, LANDMARKS.shipping)) {
      const gained = sellAllHarvestBasket(world);
      if (gained > 0) {
        world.spawnFloatingText(8.2, 0.1, `Sold +${gained}g!`, '#ffe066');
      }
      return;
    }

    if (click.tile) {
      const dist = Math.hypot(
        click.tile.col + 0.5 - world.gardener.x,
        click.tile.row + 0.5 - world.gardener.y,
      );
      if (dist <= 1.65) {
        applyToolAtTile(world, click.tile.col, click.tile.row, true);
      } else {
        world.gardener.pendingTarget = {
          x: click.tile.col + 0.5,
          y: click.tile.row + 0.5,
          action: 'tile',
          col: click.tile.col,
          row: click.tile.row,
          smartAssist: true,
        };
      }
    }
  }

  function handleKeys(keys) {
    for (const key of keys) {
      audio.unlock();

      if (uiState.showWelcome) {
        if (key === ' ' || key === 'Enter') uiState.showWelcome = false;
        continue;
      }

      if (world.seasonLedger) {
        if (key === ' ' || key === 'Enter' || key === 'Escape') advanceToNextSeason(world);
        continue;
      }

      if (world.dayReport) {
        if (key === ' ' || key === 'Enter' || key === 'Escape') world.dayReport = null;
        continue;
      }

      if (key === 'm') {
        audio.toggleMute();
        continue;
      }
      if (key === 'p') {
        uiState.paused = !uiState.paused;
        continue;
      }
      if (key === 'Escape') {
        uiState.shopOpen = false;
        uiState.paused = false;
        continue;
      }
      if (key === 'b') {
        uiState.shopOpen = !uiState.shopOpen;
        continue;
      }
      if (key === 'r') {
        const best = Math.max(loadBestScore(), world.bestSeasonScore, world.seasonScore);
        saveBestScore(best);
        world = createGardenWorld(worldSeed, audio);
        world.bestSeasonScore = best;
        uiState.shopOpen = false;
        uiState.paused = false;
        continue;
      }

      if (uiState.shopOpen || uiState.paused) {
        if (key === ' ' && uiState.paused) uiState.paused = false;
        continue;
      }

      const toolFromDigit = input.toolIndexFromKey(key);
      if (toolFromDigit) {
        selectGardenerTool(world.gardener, toolFromDigit);
        continue;
      }
      if (key === 'q' || key === 'Tab') {
        cycleSelectedSeed();
        continue;
      }
      if (key === 'n') {
        handleDayAdvance();
        continue;
      }
      if (key === 'c') {
        applyCompostToTile(world, world.gardener.col, world.gardener.row);
        continue;
      }
      if (key === ' ' || key === 'e' || key === 'Enter') {
        applyToolAtTile(world, world.gardener.col, world.gardener.row, false);
      }
    }
  }

  let accumulator = 0;
  let lastTime = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - lastTime) / 1000, MAX_FRAME_SECONDS);
    lastTime = now;
    accumulator += elapsed;

    handleKeys(input.drainKeys());
    for (const click of input.drainClicks()) {
      audio.unlock();
      handleWorldClick(click);
    }

    const modalFrozen = uiState.showWelcome || uiState.shopOpen || uiState.paused || Boolean(world.dayReport) || Boolean(world.seasonLedger);
    const moveAxis = modalFrozen ? { x: 0, y: 0 } : input.getMoveAxis();

    while (accumulator >= FIXED_STEP) {
      stepGardenWorld(world, FIXED_STEP, moveAxis, modalFrozen);
      accumulator -= FIXED_STEP;
    }

    uiState.hoverTile = modalFrozen ? null : input.getHoverTile();
    renderer.draw(world, uiState);
  }

  announceStatus('Bloomfield loaded. Press Space or click Start Gardening to begin.');
  requestAnimationFrame(frame);
}

if (shotName) {
  runScreenshotMode(shotName);
} else {
  runInteractiveGame();
}
