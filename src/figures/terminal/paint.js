import { colours, fillCell } from '../../lib/pixel.js';
import { MAX_DAY_HOURS, dayBars, occupancy } from './cluster.js';
import { barsLayout, campusLayout, mainArea, mapLayout, seatAt } from './areas.js';
import { BLOCK_ROWS, BLOCK_TOP, EXPRESS_ROW, LABEL_ROW, STILL_TICK, TRACK_ROW, packetAt, planTrip, stripLayout } from './strip.js';
import { LANE_NAMES, LANES } from './trace.js';
import { ME } from './samples.js';

const FONT = '10px "Geist Mono", ui-monospace, monospace';
const SEAT = { empty: colours.pale, taken: colours.mid, friend: colours.accent, you: colours.ink };
const DIM = { empty: colours.faint, taken: colours.pale, friend: colours.accent, you: colours.ink };
const SMALL = { empty: colours.faint, taken: colours.dark, friend: colours.accent, you: colours.ink };
const PULSE_TICKS = 10;
const PULSES = 3;
const DAYS = 14;

function block(context, col, row, width, height, cell, colour) {
  for (let y = row; y < row + height; y += 1) {
    for (let x = col; x < col + width; x += 1) fillCell(context, x, y, cell, colour);
  }
}

function ring(context, seat, distance, cell, colour) {
  const left = seat.col - distance;
  const top = seat.top - distance;
  const side = seat.size + distance * 2;
  for (let step = 0; step < side; step += 1) {
    fillCell(context, left + step, top, cell, colour);
    fillCell(context, left + step, top + side - 1, cell, colour);
    fillCell(context, left, top + step, cell, colour);
    fillCell(context, left + side - 1, top + step, cell, colour);
  }
}

function text(context, words, x, y, align = 'left') {
  context.font = FONT;
  context.textAlign = align;
  context.textBaseline = 'middle';
  context.fillStyle = colours.dark;
  const half = align === 'center' ? context.measureText(words).width / 2 : 0;
  const right = context.canvas.width / (context.getTransform().a || 1);
  context.fillText(words, Math.max(half, Math.min(right - half, x)), y);
}

function tag(context, words, x, y, width) {
  context.font = FONT;
  const span = context.measureText(words).width + 8;
  const left = Math.max(0, Math.min(width - span, x - span / 2));
  context.clearRect(left, y - 8, span, 16);
  text(context, words, left + 4, y);
}

function paintStrip(context, strip, cell, packet, labels) {
  const centres = LANES.map((lane) => strip.blocks[lane].centre);
  const span = centres[centres.length - 1] - centres[0] + 1;
  block(context, centres[0], EXPRESS_ROW, span, 1, cell, colours.faint);
  block(context, centres[0], TRACK_ROW, span, 1, cell, colours.faint);
  const active = packet ? [packet.step.from, packet.step.to] : [];
  for (const lane of LANES) {
    const { col, width, centre } = strip.blocks[lane];
    fillCell(context, centre, BLOCK_TOP - 1, cell, colours.faint);
    block(context, col, BLOCK_TOP, width, BLOCK_ROWS, cell, active.includes(lane) ? colours.ink : colours.dark);
    if (lane === 'worker') fillCell(context, centre, BLOCK_TOP + 1, cell, colours.accent);
    if (labels) text(context, LANE_NAMES[lane].toUpperCase(), (centre + 0.5) * cell, (BLOCK_TOP + BLOCK_ROWS + 1) * cell, 'center');
  }
  if (!packet) return;
  if (packet.local) {
    if (packet.on) fillCell(context, strip.blocks[packet.step.from].centre, BLOCK_TOP - 1, cell, colours.ink);
  } else {
    packet.trail.forEach(([col, row], index) => fillCell(context, col, row, cell, index < packet.fresh ? colours.mid : colours.pale));
    if (packet.step.kind !== 'error' || packet.on) fillCell(context, packet.head[0], packet.head[1], cell, colours.ink);
  }
  const route = packet.local ? LANE_NAMES[packet.step.from].toUpperCase() : `${LANE_NAMES[packet.step.from].toUpperCase()} → ${LANE_NAMES[packet.step.to].toUpperCase()}`;
  if (labels) text(context, `${route} · ${packet.step.label}`, cell, Math.max(7, (LABEL_ROW + 0.9) * cell));
}

function paintSeat(context, seat, cell, look) {
  block(context, seat.col, seat.top, seat.size, seat.size, cell, look[seat.state]);
  if (seat.state !== 'you' || seat.size < 3) return;
  const inner = seat.size - 2;
  block(context, seat.col + 1, seat.top + 1, inner, inner, cell, colours.faint);
}

function paintMap(context, map, cell, focus, t, small) {
  const pulsing = focus === 'friends' && t < PULSE_TICKS * PULSES * 2 && Math.floor(t / PULSE_TICKS) % 2 === 1;
  const look = focus === 'friends' ? { ...DIM, friend: pulsing ? colours.dark : colours.accent } : small ? SMALL : SEAT;
  for (const seat of map.seats) paintSeat(context, seat, cell, look);
  const mine = map.seats.find((seat) => seat.login === ME);
  if (focus === 'me' && mine) ring(context, mine, Math.max(1, 7 - Math.floor(t / 2)), cell, colours.ink);
}

function paintCampus(context, area, cell, t, labels) {
  campusLayout(area).forEach((place, index) => {
    if (t < index * 4) return;
    const { scale } = place;
    for (const seat of place.seats) block(context, place.col + (seat.post - 1) * scale, place.row + (seat.row - 1) * scale, scale, scale, cell, SEAT[seat.state]);
    const { taken, total } = occupancy(place.name);
    const length = place.posts * scale;
    const filled = Math.round((taken / total) * length);
    const barRow = place.row + place.rows * scale + 1;
    block(context, place.col, barRow, filled, 1, cell, colours.ink);
    block(context, place.col + filled, barRow, length - filled, 1, cell, colours.pale);
    if (labels) text(context, `${place.name} ${taken}/${total}`, place.col * cell, (place.row - 0.5) * cell);
  });
}

function paintBars(context, area, cell, t, labels) {
  const bars = dayBars(ME, DAYS);
  const layout = barsLayout(area, DAYS);
  bars.forEach((bar, index) => {
    const col = layout.left + index * (layout.width + 1);
    const cells = Math.round((bar.hours / MAX_DAY_HOURS) * layout.height);
    const shown = Math.min(cells, Math.max(0, t - index));
    if (!cells) block(context, col, layout.bottom, layout.width, 1, cell, colours.pale);
    block(context, col, layout.bottom - shown + 1, layout.width, shown, cell, colours.mid);
    if (shown) block(context, col, layout.bottom - shown + 1, layout.width, 1, cell, colours.ink);
  });
  if (!labels) return;
  const total = bars.reduce((sum, bar) => sum + bar.hours, 0);
  text(context, `${ME} · one column a day · ${total} h over ${DAYS} days`, layout.left * cell, (layout.bottom + 2) * cell);
}

function planFor(cache, strip, run) {
  const key = `${strip.cols}:${cache.runId}`;
  if (cache.key !== key) {
    cache.key = key;
    cache.plan = planTrip(strip, run.steps);
  }
  return cache.plan;
}

function pointed(map, scene, cell) {
  const { pointer } = scene;
  const hovered = pointer?.inside ? seatAt(map, Math.floor(pointer.x / cell), Math.floor(pointer.y / cell)) : null;
  if (hovered || !scene.cursor) return hovered;
  return map.seats.find((seat) => seat.row === scene.cursor.row && seat.post === scene.cursor.post) ?? null;
}

export function drawJaponette(context, frame, scene) {
  const { width, height } = frame;
  const { cell, run, labels, small } = scene;
  context.clearRect(0, 0, width, height);
  const cols = Math.floor(width / cell);
  const rows = Math.floor(height / cell);
  if (cols < 8 || rows < 12) return;
  const strip = stripLayout(cols);
  const plan = planFor(scene.cache, strip, run);
  const arrived = scene.tick >= plan.total;
  const view = arrived ? run.to : run.from;
  const t = arrived ? scene.tick - plan.total : STILL_TICK;
  paintStrip(context, strip, cell, packetAt(plan, scene.tick), labels);
  const area = mainArea(cols, rows);
  if (view.kind === 'campus') paintCampus(context, area, cell, t, labels);
  if (view.kind === 'logtime') paintBars(context, area, cell, t, labels);
  if (view.kind !== 'map') return;
  const map = mapLayout(area, view.cluster);
  paintMap(context, map, cell, view.focus, t, small);
  const seat = pointed(map, scene, cell);
  if (seat && labels) {
    ring(context, seat, 1, cell, colours.dark);
    tag(context, seat.login ? `${seat.host} · ${seat.login}` : seat.host, (seat.col + seat.size / 2) * cell, (seat.top - 1.5) * cell, width);
  }
}
