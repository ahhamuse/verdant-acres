// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 garden is scaled to fit the window and centred. Flat shapes
// and canvas text; every crop is recognisable at every growth stage, the
// gardener always holds the watering can, and the season calendar, seed
// inventory and harvest basket are always on screen.
import { FIELD, FONT, PALETTE, PLOT, COLS, ROWS, CROPS, CROP_IDS, STAGE_NAMES, SEASONS, DAYS_PER_SEASON, TOOLS, TOOL_NAMES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SKY = { Spring: '#a8d8ea', Summer: '#8ec9ee', Autumn: '#e8b06a', Winter: '#c3d4e2' };
const GRASS = { Spring: '#6faf4e', Summer: '#5da244', Autumn: '#a8a04e', Winter: '#8fae9a' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', bold = false) {
    ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function plotXY(index) {
    const row = Math.floor(index / COLS);
    const col = index % COLS;
    return { x: PLOT.x0 + col * (PLOT.w + PLOT.gapX), y: PLOT.y0 + row * (PLOT.h + PLOT.gapY) };
  }

  function drawCrop(plot, cx, cy) {
    const crop = CROPS[plot.crop];
    const stage = plot.crop ? (plot.growth >= 1 ? 3 : plot.growth >= 0.66 ? 2 : plot.growth >= 0.3 ? 1 : 0) : -1;
    if (stage < 0) return;
    if (stage === 0) {
      ctx.fillStyle = '#8a6d4b';
      for (const [dx, dy] of [[-8, 2], [6, -2], [0, 6]]) { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2); ctx.fill(); }
      return;
    }
    // Leaves, bigger with each stage.
    ctx.fillStyle = crop.leaf;
    const s = stage === 1 ? 10 : stage === 2 ? 16 : 20;
    for (const [dx, dy] of [[-s, -4], [s, -4], [0, -s]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, s * 0.55, s * 0.35, dx * 0.04, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 1) return;
    // Stem and fruit.
    ctx.strokeStyle = '#2f7d3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - s - 6); ctx.stroke();
    if (stage === 2) {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.arc(cx, cy - 6, s * 0.7, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (plot.crop === 'carrot') {
      ctx.fillStyle = crop.colour;
      ctx.beginPath(); ctx.moveTo(cx - 9, cy - 2); ctx.lineTo(cx + 9, cy - 2); ctx.lineTo(cx, cy + 20); ctx.closePath(); ctx.fill();
    } else if (plot.crop === 'pumpkin') {
      ctx.fillStyle = crop.colour;
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 20, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c96a12'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx, cy + 18); ctx.stroke();
    } else {
      for (const [dx, dy] of [[-12, 2], [10, -2], [0, 10]]) {
        ctx.fillStyle = crop.colour;
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(cx + dx - 2, cy + dy - 2, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (stage === 3) {
      ctx.fillStyle = '#fff8b0';
      for (const [dx, dy] of [[-22, -14], [22, -16], [0, -22]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawGarden(state, world) {
    // Sky, sun, grass, fence.
    const season = world.seasonName();
    ctx.fillStyle = SKY[season] || SKY.Spring;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(1150, 72, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = GRASS[season] || GRASS.Spring;
    ctx.fillRect(0, 120, FIELD.width, FIELD.height - 120);
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(0, 108, FIELD.width, 8);
    for (let x = 20; x < FIELD.width; x += 90) ctx.fillRect(x, 96, 10, 22);
    // Beds.
    for (let index = 0; index < state.plots.length; index += 1) {
      const plot = state.plots[index];
      const { x, y } = plotXY(index);
      ctx.fillStyle = '#5d3f24';
      roundRect(ctx, x - 4, y - 4, PLOT.w + 8, PLOT.h + 8, 10); ctx.fill();
      ctx.fillStyle = plot.watered ? PALETTE.soilWet : PALETTE.soil;
      roundRect(ctx, x, y, PLOT.w, PLOT.h, 8); ctx.fill();
      if (plot.tilled) {
        ctx.strokeStyle = PALETTE.soilLine; ctx.lineWidth = 2;
        for (let i = 1; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(x + 8, y + i * 20); ctx.lineTo(x + PLOT.w - 8, y + i * 20); ctx.stroke(); }
      }
      if (plot.watered) {
        ctx.fillStyle = PALETTE.water;
        for (const [dx, dy] of [[14, 14], [PLOT.w - 18, 20], [30, PLOT.h - 14]]) {
          ctx.beginPath(); ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
      drawCrop(plot, x + PLOT.w / 2, y + PLOT.h / 2 + 6);
      if (plot.pest) {
        ctx.fillStyle = '#222';
        ctx.beginPath(); ctx.arc(x + PLOT.w - 16, y + 16, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center';
        ctx.fillText('!', x + PLOT.w - 16, y + 20);
      }
      if (plot.withered) {
        ctx.fillStyle = 'rgba(90,70,40,0.55)';
        roundRect(ctx, x, y, PLOT.w, PLOT.h, 8); ctx.fill();
        text('withered', x + PLOT.w / 2, y + PLOT.h / 2, 13, '#fff', 'center', true);
      }
    }
    drawGardener(state);
  }

  /** The gardener stands at the garden's edge, watering can in hand. */
  function drawGardener(state) {
    const gx = 1140; const gy = 516;
    // Straw hat.
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath(); ctx.ellipse(gx, gy - 58, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(gx - 18, gy - 76, 36, 20);
    // Head and apron.
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.arc(gx, gy - 44, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a7d4f';
    roundRect(ctx, gx - 20, gy - 30, 40, 52, 8); ctx.fill();
    ctx.fillStyle = '#3f6d43';
    ctx.fillRect(gx - 20, gy + 22, 14, 26); ctx.fillRect(gx + 6, gy + 22, 14, 26);
    // Arm out to the watering can.
    ctx.strokeStyle = '#f2c9a0'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(gx - 14, gy - 18); ctx.lineTo(gx - 44, gy - 2); ctx.stroke();
    // Watering can in hand.
    ctx.fillStyle = '#4aa8dd';
    roundRect(ctx, gx - 72, gy - 14, 32, 22, 5); ctx.fill();
    ctx.fillStyle = '#2f7fb8';
    ctx.beginPath(); ctx.moveTo(gx - 72, gy - 8); ctx.lineTo(gx - 88, gy + 2); ctx.lineTo(gx - 88, gy + 8); ctx.lineTo(gx - 72, gy + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2f7fb8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(gx - 40, gy - 4, 10, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    // Droplets when the watering can is the active tool.
    if (state.selectedTool === 'water') {
      ctx.fillStyle = '#7cc4ee';
      const t = (state.elapsed * 2) % 1;
      for (let i = 0; i < 4; i += 1) {
        const yy = gy + 10 + ((t * 26 + i * 7) % 26);
        ctx.beginPath(); ctx.arc(gx - 90 + i * 3, yy, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    text('Mira the gardener', gx - 40, gy + 66, 13, '#fff', 'center');
  }

  function drawHud(state, world) {
    ctx.fillStyle = 'rgba(29,43,31,0.92)';
    ctx.fillRect(0, 0, FIELD.width, 96);
    text('🌱 VERDANT ACRES', 24, 38, 30, PALETTE.title, 'left', true);
    text(`${world.seasonName()} · Day ${Math.min(state.day, 28)} of 28`, 24, 66, 17, '#cfe3b8');
    // Season calendar: four seasons, seven day dots each, today marked.
    const calX = 470; const calY = 14;
    text('SEASON CALENDAR', calX, calY + 12, 12, '#9fb98a', 'left', true);
    SEASONS.forEach((season, si) => {
      const sx = calX + si * 118;
      const active = si === world.seasonIndex();
      text(season, sx, calY + 34, 13, active ? '#ffd76a' : '#8aa37a', 'left', active);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dx = sx + d * 15;
        const isToday = active && d === world.seasonDay() - 1;
        const past = si < world.seasonIndex() || (active && d < world.seasonDay() - 1);
        ctx.fillStyle = isToday ? '#ffd76a' : past ? '#5da244' : '#3a4d38';
        ctx.beginPath(); ctx.arc(dx + 5, calY + 48, isToday ? 7 : 5, 0, Math.PI * 2); ctx.fill();
        if (isToday) { ctx.fillStyle = '#2c3a24'; ctx.font = `bold 9px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(d + 1), dx + 5, calY + 51); }
      }
    });
    // Weather, coins, energy.
    const weatherLabel = state.weather === 'rainy' ? '🌧 Rain' : state.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny';
    text(weatherLabel, 960, 38, 17, '#fff');
    text(`🪙 ${state.coins} coins`, 960, 66, 17, PALETTE.coin, 'left', true);
    text(`⚡ ${state.energy}`, 1120, 38, 17, '#9fe870', 'left', true);
    text(`★ ${state.score}`, 1120, 66, 17, '#fff', 'left', true);
    // Message line under the HUD.
    ctx.fillStyle = 'rgba(253,246,227,0.95)';
    roundRect(ctx, 24, 100, 760, 30, 8); ctx.fill();
    text(state.message, 36, 120, 15, PALETTE.text);
  }

  function drawToolbar(state, world) {
    const y = 566;
    ctx.fillStyle = 'rgba(253,246,227,0.96)';
    roundRect(ctx, 16, y, 1248, 140, 12); ctx.fill();
    // Tools.
    text('TOOLS  (keys 1–5)', 32, y + 22, 12, PALETTE.muted, 'left', true);
    TOOLS.forEach((tool, i) => {
      const x = 32 + i * 108;
      const selected = state.selectedTool === tool;
      ctx.fillStyle = selected ? '#ffe9a8' : '#efe6cf';
      roundRect(ctx, x, y + 30, 98, 44, 8); ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.accent : '#cbbf9d'; ctx.lineWidth = 2;
      roundRect(ctx, x, y + 30, 98, 44, 8); ctx.stroke();
      text(`${i + 1} ${TOOL_NAMES[tool]}`, x + 49, y + 58, 13, PALETTE.text, 'center', selected);
    });
    // Seed packets with counts; click one to pick it.
    text('SEEDS  (keys Q W E R — click a packet, then Plant)', 32, y + 98, 12, PALETTE.muted, 'left', true);
    CROP_IDS.forEach((crop, i) => {
      const x = 32 + i * 118;
      const selected = state.selectedSeed === crop;
      ctx.fillStyle = selected ? '#ffe9a8' : '#fff';
      roundRect(ctx, x, y + 106, 108, 26, 6); ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.accent : '#cbbf9d'; ctx.lineWidth = 1.5;
      roundRect(ctx, x, y + 106, 108, 26, 6); ctx.stroke();
      ctx.fillStyle = CROPS[crop].colour;
      ctx.beginPath(); ctx.arc(x + 14, y + 119, 6, 0, Math.PI * 2); ctx.fill();
      text(`${CROPS[crop].name} ×${state.seeds[crop]}  $${CROPS[crop].seedPrice}`, x + 26, y + 124, 12, PALETTE.text, 'left', selected);
    });
    // Harvest basket.
    const hx = 560;
    text('HARVEST BASKET', hx, y + 98, 12, PALETTE.muted, 'left', true);
    CROP_IDS.forEach((crop, i) => {
      text(`${CROPS[crop].name} ×${state.harvest[crop]}`, hx + i * 92, y + 124, 13, PALETTE.text, 'left', true);
    });
    // Market order.
    const order = state.order;
    text('MARKET ORDER', 980, y + 22, 12, PALETTE.muted, 'left', true);
    if (order) {
      text(order.done ? `✓ ${order.qty} ${CROPS[order.crop].name} — done!` : `${order.qty} × ${CROPS[order.crop].name} → +${order.reward} coins`, 980, y + 48, 14, PALETTE.text, 'left', true);
      text(order.done ? 'New order comes in 3 days' : 'Press O to deliver at market', 980, y + 70, 12, PALETTE.muted);
    }
    text('SPACE: End day  ·  P: Pause', 980, y + 134, 12, PALETTE.text, 'left', true);
    // End Day button.
    ctx.fillStyle = '#e07840';
    roundRect(ctx, 1120, y + 84, 124, 40, 8); ctx.fill();
    text('☀ End Day', 1182, y + 110, 15, '#fff', 'center', true);
  }

  function drawPanel(title, lines, prompt, best) {
    const width = 640;
    const height = 150 + lines.length * 34;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    ctx.fillStyle = 'rgba(20,30,20,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, width, height, 14); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3;
    roundRect(ctx, x, y, width, height, 14); ctx.stroke();
    text(title, FIELD.width / 2, y + 62, 42, PALETTE.text, 'center', true);
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 108 + i * 34, 20, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + height - 30, 20, PALETTE.accent, 'center', true);
    if (best > 0) text(`Best score: ${best}`, FIELD.width / 2, y + height - 58, 15, PALETTE.muted, 'center');
  }

  function draw(state, screen, best, world) {
    resize();
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(-view.x / view.scale, -view.y / view.scale, FIELD.width + 2 * view.x / view.scale, FIELD.height + 2 * view.y / view.scale);
    drawGarden(state, world);
    drawHud(state, world);
    drawToolbar(state, world);
    if (screen === SCREEN_TITLE) {
      drawPanel('🌱 VERDANT ACRES', [
        'Till the soil, plant seeds, water them daily,',
        'harvest ripe crops and fill market orders.',
        'Four seasons, four crops — a full year in 28 days.',
      ], 'Press Space or click to start  ·  Keys 1–5 tools, Q–R seeds', best);
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P or Space to keep gardening', best);
    } else if (screen === SCREEN_OVER) {
      drawPanel('🎉 HARVEST FESTIVAL', [
        `Year complete — ${state.harvestedTotal} crops harvested, ${state.ordersDone} market orders filled,`,
        `${state.wateredTotal} waterings, ${state.coins} coins earned. Score ${state.score}.`,
        'Mira hangs the watering can up for winter. See you next spring!',
      ], 'Press Space to plant a new year', best);
    }
  }

  return { draw, plotXY };
}
