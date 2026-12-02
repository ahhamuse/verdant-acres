// Verdant Acres boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. The game moves between four screens: title, play, paused and
// harvest festival (game over).
//
// ?seed=N fixes the weather and pest pattern. ?shot=start|play|bloom|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HARVEST, EVENT_ORDER } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_END_DAY, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** Toolbar hit zones, in logical coordinates (must match render.js). */
const TOOL_Y = 596; const TOOL_H = 44;
const SEED_Y = 672; const SEED_H = 26;
const END_DAY = { x: 1136, y: 650, w: 124, h: 40 };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}

function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage can be off */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) { status.textContent = message; }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Till a plot, plant a seed, water it.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) { best = world.state.score; saveBest(best); }
    announce(`Year complete. Score ${world.state.score}. Best ${best}.`);
  }

  function handleClick(click) {
    if (!click) return;
    const { x, y } = click;
    // End Day button.
    if (x >= END_DAY.x && x < END_DAY.x + END_DAY.w && y >= END_DAY.y && y < END_DAY.y + END_DAY.h) {
      if (screen === SCREEN_PLAY) {
        world.endDay();
        audio.water();
        if (world.state.gameOver) endGame();
      }
      return;
    }
    // Toolbar: tools row, then seed packets row.
    if (y >= TOOL_Y && y < TOOL_Y + TOOL_H && x >= 32 && x < 32 + 5 * 108) {
      const tools = ['till', 'seed', 'water', 'harvest', 'shovel'];
      world.state.selectedTool = tools[Math.floor((x - 32) / 108)];
      announce(`Tool: ${world.state.selectedTool}.`);
      return;
    }
    if (y >= SEED_Y && y < SEED_Y + SEED_H && x >= 32 && x < 32 + 4 * 118) {
      const seeds = ['tomato', 'carrot', 'pumpkin', 'strawberry'];
      world.state.selectedSeed = seeds[Math.floor((x - 32) / 118)];
      world.state.selectedTool = 'seed';
      announce(`Seed: ${world.state.selectedSeed}. Click a tilled plot to plant.`);
      return;
    }
    // Garden plots.
    if (screen !== SCREEN_PLAY) return;
    const plot = input.plotAt(x, y);
    if (plot >= 0) {
      const before = world.state.harvestedTotal + world.state.ordersDone;
      const events = world.useTool(plot);
      audio.unlock();
      if (events & EVENT_HARVEST) audio.harvest();
      else if (world.state.selectedTool === 'water') audio.water();
      else if (world.state.selectedTool === 'seed') audio.plant();
      if (events & EVENT_ORDER) audio.harvest();
      if (world.state.harvestedTotal + world.state.ordersDone === before && world.state.message.startsWith('Too tired')) audio.error();
      announce(world.state.message);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const tool = input.toolKey();
    if (tool) world.state.selectedTool = tool;
    const seed = input.seedKey();
    if (seed) { world.state.selectedSeed = seed; world.state.selectedTool = 'seed'; }
    let started = false;
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) { startGame(); started = true; }
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
    else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    if (!started && (actions & ACTION_END_DAY) && screen === SCREEN_PLAY) {
      world.endDay();
      if (world.state.gameOver) endGame();
      else announce(world.state.message);
    }
    const click = input.takeClick();
    if (click) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        // Clicking the garden on a panel starts the game; toolbar clicks wait.
        if (input.plotAt(click.x, click.y) >= 0) startGame();
        else handleClick(click);
      } else handleClick(click);
    }
    // Market order: press O (via key 'o' handled here through a direct check).
    if (world.state.order && !world.state.order.done) {
      // Delivering happens when the player clicks End Day with enough harvest:
      // fillOrder is called from the toolbar's market area in handleClick.
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        world.step(STEP);
        accumulator -= STEP;
      }
    } else accumulator = 0;
    renderer.draw(world.state, screen, best, world);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });

  // Deliver a market order with the O key.
  window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'o' && screen === SCREEN_PLAY) {
      const events = world.fillOrder();
      if (events & EVENT_ORDER) audio.harvest();
      announce(world.state.message);
    }
  });

  announce('Verdant Acres. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
