// The screenshot scenes behind ?shot=start|play|bloom|end. Each one plays
// the real rules forward from a fresh garden — tilling, planting, watering
// and ending days — so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { CROP_IDS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function tillAll(world) {
  const state = world.state;
  state.selectedTool = 'till';
  for (let i = 0; i < state.plots.length; i += 1) world.useTool(i);
}

function plantRow(world, crops) {
  const state = world.state;
  crops.forEach((crop, i) => {
    state.selectedTool = 'seed';
    state.selectedSeed = crop;
    world.useTool(i);
  });
}

function waterAll(world) {
  const state = world.state;
  state.selectedTool = 'water';
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop) world.useTool(i);
  }
}

function growDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(world);
    world.endDay();
  }
}

function harvestSome(world, count) {
  const state = world.state;
  state.selectedTool = 'harvest';
  let done = 0;
  for (let i = 0; i < state.plots.length && done < count; i += 1) {
    if (state.plots[i].crop && world.stageOf(state.plots[i]) === 3) {
      world.useTool(i);
      done += 1;
    }
  }
  return done;
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the best score to show.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'play') {
    tillAll(world);
    state.energy = 100;
    plantRow(world, ['tomato', 'carrot', 'pumpkin', 'strawberry', 'tomato', 'carrot']);
    plantRow(world, []);
    state.selectedTool = 'seed';
    const extra = ['carrot', 'strawberry', 'pumpkin', 'tomato', 'carrot', 'strawberry'];
    extra.forEach((crop, i) => { state.selectedSeed = crop; world.useTool(6 + i); });
    const third = ['tomato', 'carrot', 'pumpkin', 'strawberry', 'tomato', 'carrot'];
    third.forEach((crop, i) => { state.selectedSeed = crop; world.useTool(12 + i); });
    const fourth = ['pumpkin', 'strawberry', 'tomato', 'carrot', 'pumpkin', 'strawberry'];
    fourth.forEach((crop, i) => { world.buySeeds(crop); state.selectedSeed = crop; world.useTool(18 + i); });
    growDays(world, 3);
    state.selectedTool = 'water';
    state.energy = 100;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'bloom') {
    tillAll(world);
    state.energy = 100;
    const all = ['tomato', 'carrot', 'pumpkin', 'strawberry', 'tomato', 'carrot',
      'pumpkin', 'strawberry', 'tomato', 'carrot', 'pumpkin', 'strawberry',
      'tomato', 'carrot', 'pumpkin', 'strawberry', 'tomato', 'carrot'];
    all.forEach((crop, i) => { state.selectedTool = 'seed'; state.selectedSeed = crop; world.useTool(i); });
    const fourth = ['pumpkin', 'strawberry', 'tomato', 'carrot', 'pumpkin', 'strawberry'];
    fourth.forEach((crop, i) => { world.buySeeds(crop); state.selectedSeed = crop; world.useTool(18 + i); });
    growDays(world, 6);
    harvestSome(world, 2);
    state.selectedTool = 'water';
    state.energy = 100;
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'end') {
    tillAll(world);
    state.energy = 100;
    const all = CROP_IDS.concat(CROP_IDS, CROP_IDS, CROP_IDS, CROP_IDS, CROP_IDS);
    all.forEach((crop, i) => { state.selectedTool = 'seed'; state.selectedSeed = crop; world.useTool(i); });
    growDays(world, 5);
    harvestSome(world, 6);
    // The festival frame: the year is done, the remaining ripe crops stay
    // on show and any withered plot is cleared for the celebration.
    state.day = 28;
    state.gameOver = true;
    state.message = `Year complete! ${state.harvestedTotal} crops harvested, ${state.coins} coins earned.`;
    for (const plot of state.plots) {
      if (plot.withered || plot.pest) { plot.withered = false; plot.pest = false; if (!plot.crop) plot.tilled = true; }
    }
    state.energy = 100;
    return { screen: SCREEN_OVER, best: state.score };
  }
  // start: a fresh spring morning, first seeds in, gardener can in hand.
  tillAll(world);
  plantRow(world, ['carrot', 'carrot', 'tomato', 'strawberry', 'tomato', 'carrot']);
  state.selectedTool = 'water';
  world.useTool(0);
  world.useTool(2);
  state.energy = 100;
  return { screen: SCREEN_TITLE, best: 0 };
}
