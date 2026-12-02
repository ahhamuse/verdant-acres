// Verdant Acres: every tuning number, crop and colour in one place.
// The garden is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One season lasts this many days; a full year is four seasons. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 28;

/** Garden layout: 4 beds of 6 plots each. */
export const COLS = 6;
export const ROWS = 4;
export const PLOT = { w: 118, h: 86, gapX: 14, gapY: 12, x0: 36, y0: 148 };

/** Tools the player picks with keys 1-5 or a mouse click. */
export const TOOLS = ['till', 'seed', 'water', 'harvest', 'shovel'];
export const TOOL_NAMES = {
  till: 'Till', seed: 'Plant seed', water: 'Water can', harvest: 'Harvest', shovel: 'Clear plot',
};

/** Crops: price of a seed, sale price, days to mature, season it loves. */
export const CROPS = {
  tomato: { name: 'Tomato', seedPrice: 6, sellPrice: 14, growDays: 3, season: 'Summer', colour: '#e5484d', leaf: '#3f9e4d' },
  carrot: { name: 'Carrot', seedPrice: 4, sellPrice: 10, growDays: 2, season: 'Spring', colour: '#f08c2e', leaf: '#57a773' },
  pumpkin: { name: 'Pumpkin', seedPrice: 8, sellPrice: 20, growDays: 4, season: 'Autumn', colour: '#f28c1a', leaf: '#2f7d3a' },
  strawberry: { name: 'Strawberry', seedPrice: 7, sellPrice: 16, growDays: 3, season: 'Spring', colour: '#e63956', leaf: '#4caf6d' },
};
export const CROP_IDS = ['tomato', 'carrot', 'pumpkin', 'strawberry'];

/** Growth stages: 0 seed, 1 sprout, 2 growing, 3 mature. */
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Ready to pick'];

export const START_COINS = 40;
export const START_SEEDS = { tomato: 5, carrot: 6, pumpkin: 3, strawberry: 4 };
export const MAX_ENERGY = 100;
export const WATER_COST = 2;
export const TILL_COST = 2;

export const PALETTE = {
  backdrop: '#1d2b1f',
  skySpring: '#a8d8ea', skySummer: '#8ec9ee', skyAutumn: '#e8b06a', skyWinter: '#c3d4e2',
  grass: '#6faf4e', grassDry: '#9db356',
  soil: '#6b4a2f', soilWet: '#4e3421', soilLine: '#54381f',
  bed: '#7d5a38', fence: '#a97c50',
  panel: '#fdf6e3', panelEdge: '#d9c9a3',
  text: '#2c3a24', muted: '#6b7a5e', accent: '#e07840',
  coin: '#f2c94c', water: '#4aa8dd', heart: '#e5484d',
  title: '#fff8e7',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'verdant-acres.best';
