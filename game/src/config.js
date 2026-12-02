// Core layout, simulation timing, tool tiers, and visual palette constants for Bloomfield.

export const VIRTUAL_WIDTH = 640;
export const VIRTUAL_HEIGHT = 360;
export const CANVAS_SCALE = 2;

export const FIXED_STEP = 1 / 60;
export const DAY_DURATION_SECONDS = 90;

export const GRID_COLS = 9;
export const GRID_ROWS = 4;
export const TILE_WIDTH = 48;
export const TILE_HEIGHT = 38;
export const GRID_ORIGIN_X = 104;
export const GRID_ORIGIN_Y = 126;

export const TOP_HUD_HEIGHT = 46;
export const BOTTOM_HUD_Y = 296;
export const BOTTOM_HUD_HEIGHT = 64;

export const LANDMARKS = {
  cottage: { x: 18, y: 48, w: 100, h: 56, standCol: 0, standRow: 0, label: 'Cottage [N]' },
  sign: { x: 136, y: 54, w: 112, h: 40 },
  market: { x: 270, y: 48, w: 152, h: 56, standCol: 4, standRow: 0, label: 'Market [B]' },
  well: { x: 448, y: 48, w: 88, h: 56, standCol: 7, standRow: 0, label: 'Well (Refill)' },
  shipping: { x: 550, y: 54, w: 72, h: 50, standCol: 8, standRow: 0, label: 'Crate (Sell)' },
};

export const TOOL_IDS = {
  HOE: 'hoe',
  WATERING_CAN: 'watering_can',
  SEED_POUCH: 'seed_pouch',
  HARVEST_BASKET: 'harvest_basket',
  GLOVES: 'gloves',
};

export const TOOL_ORDER = [
  TOOL_IDS.HOE,
  TOOL_IDS.WATERING_CAN,
  TOOL_IDS.SEED_POUCH,
  TOOL_IDS.HARVEST_BASKET,
  TOOL_IDS.GLOVES,
];

export const WATERING_CAN_TIERS = [
  { tier: 0, name: 'Tin Can', shortName: 'TIN', capacity: 8, pattern: 'single', cost: 0 },
  { tier: 1, name: 'Copper Can', shortName: 'COPPER', capacity: 14, pattern: 'row3', cost: 90 },
  { tier: 2, name: 'Golden Can', shortName: 'GOLD', capacity: 24, pattern: 'box3x3', cost: 220 },
];

export const COMPOST_COST = 24;
export const STARTING_GOLD = 60;
export const WEED_CLEAR_BONUS_SCORE = 12;
export const PEST_CLEAR_BONUS_SCORE = 18;
export const BEST_SCORE_STORAGE_KEY = 'bloomfield_best_season_score_v1';

export const PALETTE = {
  ink: '#231712',
  woodDark: '#3f281b',
  woodMid: '#6b442b',
  woodLight: '#9c6841',
  parchment: '#f3e5c8',
  parchmentEdge: '#cbb183',
  soilDry: '#a87449',
  soilDryRim: '#835634',
  soilWet: '#543522',
  soilWetRim: '#382114',
  waterBlue: '#4ea8de',
  waterBright: '#9be2ff',
  gold: '#f6c445',
  accentGreen: '#59a644',
  accentRed: '#d9534f',
};
