// Verdant Acres rules and state, with no drawing and no browser in it:
// plots, crops, growth, watering, pests, seasons, market orders, coins
// and energy. step() advances one fixed step; the day only moves when the
// player ends it, so growth is a decision, not a timer race.
import {
  COLS, ROWS, CROPS, CROP_IDS, DAYS_PER_SEASON, SEASONS,
  START_COINS, START_SEEDS, MAX_ENERGY, WATER_COST, TILL_COST,
} from './config.js';

export const EVENT_HARVEST = 1;
export const EVENT_PEST = 2;
export const EVENT_DAY = 4;
export const EVENT_SEASON = 8;
export const EVENT_ORDER = 16;

const WEATHERS = ['sunny', 'cloudy', 'rainy'];

function emptyPlot() {
  return { tilled: false, crop: null, growth: 0, watered: false, pest: false, withered: false };
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i += 1) plots.push(emptyPlot());
  const state = {
    plots,
    day: 1,
    coins: START_COINS,
    energy: MAX_ENERGY,
    seeds: { ...START_SEEDS },
    harvest: { tomato: 0, carrot: 0, pumpkin: 0, strawberry: 0 },
    sold: { tomato: 0, carrot: 0, pumpkin: 0, strawberry: 0 },
    selectedTool: 'water',
    selectedSeed: 'tomato',
    weather: 'sunny',
    order: null,
    ordersDone: 0,
    plantedTotal: 0,
    harvestedTotal: 0,
    wateredTotal: 0,
    message: 'Welcome to Verdant Acres! Till a plot, plant a seed, water it.',
    score: 0,
    gameOver: false,
    elapsed: 0,
  };

  function seasonIndex() { return Math.floor((state.day - 1) / DAYS_PER_SEASON) % 4; }
  function seasonName() { return SEASONS[seasonIndex()]; }
  function seasonDay() { return ((state.day - 1) % DAYS_PER_SEASON) + 1; }
  function stageOf(plot) {
    if (!plot.crop) return -1;
    if (plot.growth >= 1) return 3;
    if (plot.growth >= 0.66) return 2;
    if (plot.growth >= 0.3) return 1;
    return 0;
  }

  function newOrder() {
    const crop = CROP_IDS[Math.floor(random() * CROP_IDS.length)];
    const qty = 2 + Math.floor(random() * 3);
    state.order = { crop, qty, reward: CROPS[crop].sellPrice * qty + 12, done: false };
  }

  function reset() {
    for (const plot of plots) Object.assign(plot, emptyPlot());
    state.day = 1;
    state.coins = START_COINS;
    state.energy = MAX_ENERGY;
    state.seeds = { ...START_SEEDS };
    state.harvest = { tomato: 0, carrot: 0, pumpkin: 0, strawberry: 0 };
    state.sold = { tomato: 0, carrot: 0, pumpkin: 0, strawberry: 0 };
    state.selectedTool = 'water';
    state.selectedSeed = 'tomato';
    state.weather = 'sunny';
    state.ordersDone = 0;
    state.plantedTotal = 0;
    state.harvestedTotal = 0;
    state.wateredTotal = 0;
    state.message = 'Welcome to Verdant Acres! Till a plot, plant a seed, water it.';
    state.score = 0;
    state.gameOver = false;
    state.elapsed = 0;
    newOrder();
  }

  function spendEnergy(cost) {
    if (state.energy < cost) { state.message = 'Too tired! End the day to rest.'; return false; }
    state.energy -= cost;
    return true;
  }

  /** Apply the selected tool to plot `index`. Returns an event flag. */
  function useTool(index) {
    const plot = plots[index];
    if (!plot || state.gameOver) return 0;
    const tool = state.selectedTool;
    if (tool === 'till') {
      if (plot.tilled) { state.message = 'Already tilled. Plant a seed here.'; return 0; }
      if (!spendEnergy(TILL_COST)) return 0;
      plot.tilled = true;
      state.message = 'Soil tilled. Now plant a seed (key 2).';
      return 0;
    }
    if (tool === 'seed') {
      if (!plot.tilled) { state.message = 'Till the soil first (key 1).'; return 0; }
      if (plot.crop) { state.message = 'Something already grows here.'; return 0; }
      const seed = state.selectedSeed;
      if (state.seeds[seed] <= 0) { state.message = `Out of ${CROPS[seed].name} seeds — buy more at the market.`; return 0; }
      if (!spendEnergy(3)) return 0;
      state.seeds[seed] -= 1;
      plot.crop = seed;
      plot.growth = 0;
      plot.watered = false;
      plot.withered = false;
      state.plantedTotal += 1;
      state.message = `${CROPS[seed].name} planted. Water it every day to grow fast.`;
      return 0;
    }
    if (tool === 'water') {
      if (!plot.crop) { state.message = 'Nothing planted here to water.'; return 0; }
      if (plot.watered) { state.message = 'Already watered today.'; return 0; }
      if (!spendEnergy(WATER_COST)) return 0;
      plot.watered = true;
      state.wateredTotal += 1;
      state.message = 'Splish! Watered. Crops grow faster when watered.';
      return 0;
    }
    if (tool === 'harvest') {
      if (!plot.crop || stageOf(plot) < 3) { state.message = 'Not ripe yet — wait for the fruit to show.'; return 0; }
      if (!spendEnergy(3)) return 0;
      const crop = plot.crop;
      state.harvest[crop] += 1;
      state.harvestedTotal += 1;
      state.coins += CROPS[crop].sellPrice;
      state.score += CROPS[crop].sellPrice;
      Object.assign(plot, emptyPlot());
      state.message = `Harvested a ${CROPS[crop].name}! +${CROPS[crop].sellPrice} coins.`;
      return EVENT_HARVEST;
    }
    if (tool === 'shovel') {
      if (plot.pest) {
        plot.pest = false;
        state.message = 'Pest squashed! The crop is safe.';
        return EVENT_PEST;
      }
      if (!plot.crop && !plot.tilled) { state.message = 'Nothing to clear here.'; return 0; }
      Object.assign(plot, emptyPlot());
      state.message = 'Plot cleared.';
      return 0;
    }
    return 0;
  }

  function buySeeds(crop) {
    if (state.coins < CROPS[crop].seedPrice) { state.message = 'Not enough coins for seeds.'; return false; }
    state.coins -= CROPS[crop].seedPrice;
    state.seeds[crop] += 1;
    state.message = `Bought 1 ${CROPS[crop].name} seed.`;
    return true;
  }

  function fillOrder() {
    const order = state.order;
    if (!order || order.done) return 0;
    if (state.harvest[order.crop] < order.qty) {
      state.message = `Market order needs ${order.qty - state.harvest[order.crop]} more ${CROPS[order.crop].name}.`;
      return 0;
    }
    state.harvest[order.crop] -= order.qty;
    state.sold[order.crop] += order.qty;
    state.coins += order.reward;
    state.score += order.reward;
    state.ordersDone += 1;
    order.done = true;
    state.message = `Market order filled! +${order.reward} coins.`;
    return EVENT_ORDER;
  }

  /** End the day: crops grow, weather rolls, pests may arrive, season turns. */
  function endDay() {
    if (state.gameOver) return 0;
    let events = EVENT_DAY;
    const seasonBefore = seasonIndex();
    state.day += 1;
    state.energy = MAX_ENERGY;
    state.weather = WEATHERS[Math.floor(random() * WEATHERS.length)];
    const rain = state.weather === 'rainy';
    for (const plot of plots) {
      if (!plot.crop) continue;
      if (plot.pest && !plot.withered && random() < 0.5) {
        plot.withered = true;
        state.message = 'A pest withered a crop! Clear it with the shovel.';
      }
      const loved = CROPS[plot.crop].season === seasonName();
      let gain = (plot.watered || rain) ? 0.5 : 0.18;
      if (loved) gain += 0.12;
      if (plot.withered) gain = 0;
      plot.growth = Math.min(1, plot.growth + gain / CROPS[plot.crop].growDays * 2);
      plot.watered = rain;
      if (!plot.withered && random() < 0.03) plot.pest = true;
    }
    if (seasonIndex() !== seasonBefore) {
      events |= EVENT_SEASON;
      state.message = `${seasonName()} has arrived! ${CROPS[CROP_IDS[seasonIndex()]].name} loves this season.`;
    } else if (rain) {
      state.message = 'Rain overnight — every crop is watered for free.';
    } else {
      state.message = `Day ${state.day}. Water your crops and watch them grow.`;
    }
    if (state.day > 28) {
      state.gameOver = true;
      state.message = `Year complete! ${state.harvestedTotal} crops harvested, ${state.coins} coins earned.`;
    }
    if (state.day % 3 === 1 && (!state.order || state.order.done)) newOrder();
    return events;
  }

  function step(dt) {
    state.elapsed += dt;
    return 0;
  }

  reset();
  return {
    state, reset, step, useTool, buySeeds, fillOrder, endDay,
    seasonIndex, seasonName, seasonDay, stageOf,
  };
}
