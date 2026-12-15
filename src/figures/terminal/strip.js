import { LANES } from './trace.js';

export const TICK_MS = 60;
export const STRIP_ROWS = 10;
export const LABEL_ROW = 0;
export const EXPRESS_ROW = 2;
export const TRACK_ROW = 3;
export const BLOCK_TOP = 5;
export const BLOCK_ROWS = 3;
export const STILL_TICK = 1000000;
const MARGIN = 1;
const HOP_TICKS = 7;
const HOLD_TICKS = { error: 3, plain: 1 };
const LOCAL_TICKS = { wait: 12, plain: 4 };
const REST_TICKS = 44;

export function stripLayout(cols) {
  const width = Math.max(3, Math.min(7, Math.floor(cols / 10)));
  const span = Math.max(0, cols - 2 * MARGIN - width);
  const blocks = Object.fromEntries(LANES.map((lane, index) => {
    const col = MARGIN + Math.round((index * span) / (LANES.length - 1));
    return [lane, { col, width, centre: col + Math.floor(width / 2) }];
  }));
  return { cols, width, blocks };
}

export function hopPath(layout, from, to) {
  if (from === to) return [];
  const start = layout.blocks[from].centre;
  const end = layout.blocks[to].centre;
  const step = end > start ? 1 : -1;
  const rail = Math.abs(LANES.indexOf(to) - LANES.indexOf(from)) > 1 ? EXPRESS_ROW : TRACK_ROW;
  const path = [];
  for (let row = BLOCK_TOP - 1; row >= rail; row -= 1) path.push([start, row]);
  for (let col = start + step; col !== end + step; col += step) path.push([col, rail]);
  for (let row = rail + 1; row <= BLOCK_TOP - 1; row += 1) path.push([end, row]);
  return path;
}

function segmentOf(layout, step, start) {
  const path = hopPath(layout, step.from, step.to);
  if (!path.length) return { step, start, path, speed: 1, ticks: LOCAL_TICKS[step.kind] ?? LOCAL_TICKS.plain };
  const speed = Math.max(1, Math.ceil((path.length - 1) / (HOP_TICKS - 1)));
  return { step, start, path, speed, ticks: Math.ceil((path.length - 1) / speed) + 1 + (HOLD_TICKS[step.kind] ?? HOLD_TICKS.plain) };
}

export function planTrip(layout, steps) {
  const segments = [];
  let start = 0;
  for (const step of steps) {
    const segment = segmentOf(layout, step, start);
    segments.push(segment);
    start += segment.ticks;
  }
  return { segments, total: start };
}

export function packetAt(plan, tick) {
  const segment = plan.segments.find((item) => tick >= item.start && tick < item.start + item.ticks);
  if (!segment) return null;
  const elapsed = tick - segment.start;
  if (!segment.path.length) return { step: segment.step, local: true, on: elapsed % 4 < 2 };
  const last = segment.path.length - 1;
  const at = Math.min(last, elapsed * segment.speed);
  const trail = Array.from({ length: segment.speed * 2 }, (_, index) => segment.path[at - 1 - index]).filter(Boolean);
  return { step: segment.step, local: false, head: segment.path[at], trail, fresh: segment.speed, on: elapsed % 2 === 0 };
}

export function loopAt(plans, tick) {
  const lengths = plans.map((plan) => plan.total + REST_TICKS);
  const cycle = lengths.reduce((sum, length) => sum + length, 0);
  let left = cycle ? tick % cycle : 0;
  for (let index = 0; index < plans.length; index += 1) {
    if (left < lengths[index]) return { index, tick: left };
    left -= lengths[index];
  }
  return { index: 0, tick: 0 };
}
