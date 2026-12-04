import { barColour } from './ramp.js';
import { advance } from './motion.js';
import { moversOf } from './preview.js';
import { CELL, LEAD, barCells, regionsFor, strideFor, topHit } from './geometry.js';

const INK = '#0B0B0C';
const SOFT = '#5A5A55';
const GHOST = '#F1F1EC';
const BUMP = 2.5 * CELL;
const WAVE_GAP = 45;
const WAVE_MS = 520;
const PEAK = 0.9;
const HEAD = 4;
const SHAFT = 14;
const FONT = '10px "Geist Mono", ui-monospace, monospace';

function lerp(from, to, t) {
  return from + (to - from) * t;
}

function sideMovers(step, side) {
  return [...step.to].filter(([value, to]) => {
    const from = step.from.get(value);
    return from && from.side === side && to.side === side && from.index !== to.index;
  }).map(([value, to]) => ({ value, delta: to.index - step.from.get(value).index }));
}

function bumpedOnSide(step, side) {
  const movers = sideMovers(step, side);
  if (!movers.some((m) => m.delta > 0) || !movers.some((m) => m.delta < 0)) return [];
  const most = Math.max(...movers.map((m) => Math.abs(m.delta)));
  const farthest = movers.filter((m) => Math.abs(m.delta) === most);
  const chosen = farthest.length > 1 ? farthest.filter((m) => m.delta > 0) : farthest;
  return chosen.map((m) => m.value);
}

function bumpedOf(step) {
  if (!step.bumped) step.bumped = new Set([...bumpedOnSide(step, 0), ...bumpedOnSide(step, 1)]);
  return step.bumped;
}

function fillBar(context, x, y, cells, rows) {
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cells; col += 1) context.fillRect(x + col * CELL, y + row * CELL, CELL - 1, CELL - 1);
  }
}

function drawTracks(context, layout) {
  context.fillStyle = GHOST;
  layout.regions.forEach((region) => {
    const cells = barCells(layout.size, layout.size, region);
    for (let index = 0; index < layout.size; index += 1) fillBar(context, region.x + LEAD, index * layout.stride, cells, layout.rows);
  });
}

function glowFor(layout, index, now) {
  if (!layout.finishAt) return 0;
  const local = (now - layout.finishAt - index * WAVE_GAP) / WAVE_MS;
  if (local <= 0 || local >= 1) return 0;
  return Math.sin(Math.PI * local) * PEAK;
}

function barOf(layout, value, to) {
  const { step, t } = layout.motion;
  const from = step.from.get(value) || to;
  const bumped = bumpedOf(step).has(value);
  const x = lerp(layout.regions[from.side].x, layout.regions[to.side].x, t) + (bumped ? Math.sin(Math.PI * t) * BUMP : 0);
  const cells = barCells(value, layout.size, layout.regions[to.side]);
  const shown = step.grow ? Math.max(1, Math.round(cells * t)) : cells;
  return { value, x, y: lerp(from.index, to.index, t) * layout.stride, cells: shown, index: to.index, bumped };
}

function drawBar(context, layout, bar, now) {
  context.fillStyle = barColour(bar.value, layout.size, glowFor(layout, bar.index, now));
  fillBar(context, bar.x + LEAD, bar.y, bar.cells, layout.rows);
  context.fillStyle = SOFT;
  context.fillText(String(bar.value), bar.x + LEAD - 6, bar.y + layout.thickness / 2 + 4);
}

function drawBars(context, layout, now) {
  const bars = [...layout.motion.step.to].map(([value, to]) => barOf(layout, value, to));
  context.font = FONT;
  context.textAlign = 'right';
  bars.filter((bar) => !bar.bumped).forEach((bar) => drawBar(context, layout, bar, now));
  bars.filter((bar) => bar.bumped).forEach((bar) => drawBar(context, layout, bar, now));
}

function shownSides(layout) {
  const { step, t } = layout.motion;
  const placement = t < 0.5 ? step.from : step.to;
  return new Set([...placement.values()].filter((place) => place.index === 0).map((place) => place.side));
}

function drawTops(context, layout) {
  context.fillStyle = INK;
  shownSides(layout).forEach((side) => context.fillRect(layout.regions[side].x, 0, 3, layout.thickness));
}

function boxOf(layout, value, place) {
  const region = layout.regions[place.side];
  const width = barCells(value, layout.size, region) * CELL - 1;
  return { x: region.x + LEAD, y: place.index * layout.stride, width, height: layout.thickness };
}

function tipOf(box, mover) {
  const y = box.y + box.height / 2;
  if (mover.from.side === mover.to.side) return { x: box.x + box.width + 8, y, dx: 0, dy: Math.sign(mover.to.index - mover.from.index) };
  const dx = mover.to.side > mover.from.side ? 1 : -1;
  return { x: dx > 0 ? box.x - 4 : box.x + box.width + 4, y, dx, dy: 0 };
}

function drawArrow(context, tip) {
  const back = { x: tip.x - tip.dx * SHAFT, y: tip.y - tip.dy * SHAFT };
  context.beginPath();
  context.moveTo(back.x, back.y);
  context.lineTo(tip.x, tip.y);
  context.moveTo(tip.x - tip.dx * HEAD - tip.dy * HEAD, tip.y - tip.dy * HEAD - tip.dx * HEAD);
  context.lineTo(tip.x, tip.y);
  context.lineTo(tip.x - tip.dx * HEAD + tip.dy * HEAD, tip.y - tip.dy * HEAD + tip.dx * HEAD);
  context.stroke();
}

function drawPreview(context, layout, scene, command) {
  context.strokeStyle = INK;
  context.lineWidth = 1;
  moversOf(scene, command).forEach((mover) => {
    const box = boxOf(layout, mover.value, mover.to);
    context.setLineDash([3, 3]);
    context.strokeRect(box.x - 0.5, box.y - 0.5, box.width + 1, box.height + 1);
    context.setLineDash([]);
    drawArrow(context, tipOf(box, mover));
  });
}

function drawLift(context, layout, scene, command) {
  const [mover] = moversOf(scene, command);
  if (!mover) return;
  const box = boxOf(layout, mover.value, mover.from);
  context.strokeStyle = INK;
  context.lineWidth = 1;
  context.strokeRect(box.x - 1.5, box.y - 1.5, box.width + 3, box.height + 3);
}

function hoverCommand(context, frame, scene) {
  const hit = frame.pointer.inside ? topHit(frame.pointer, frame.width, scene.size, scene) : null;
  context.canvas.style.cursor = hit && !scene.locked ? 'pointer' : '';
  return scene.locked ? null : hit;
}

function reportLanding(scene, motion) {
  const landed = Boolean(motion.finishAt);
  if (landed !== scene.landed) scene.onLand(landed);
}

export function drawStacks(context, frame, scene) {
  const now = performance.now();
  const motion = advance(scene.motion, scene, now);
  const stride = strideFor(scene.size) * CELL;
  const layout = { size: scene.size, regions: regionsFor(frame.width), stride, thickness: stride - CELL, rows: strideFor(scene.size) - 1, motion, finishAt: motion.finishAt };
  context.canvas.dataset.settled = String(motion.settled);
  reportLanding(scene, motion);
  context.clearRect(0, 0, frame.width, frame.height);
  drawTracks(context, layout);
  drawTops(context, layout);
  drawBars(context, layout, now);
  const pressed = hoverCommand(context, frame, scene);
  if (pressed && motion.settled) drawLift(context, layout, scene, pressed);
  const preview = scene.preview || pressed;
  if (preview && motion.settled && !scene.isSorted) drawPreview(context, layout, scene, preview);
}
