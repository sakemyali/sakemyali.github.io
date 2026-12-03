import { seeded } from '../../lib/pixel.js';

const KEY_STEP = 0.04;

const random = seeded(4219);
const heights = Array.from({ length: 512 }, () => random());

export function settleAmount(col, centre, reach, active) {
  if (!active) return 0;
  const offset = (col - centre) / reach;
  return Math.exp(-offset * offset);
}

export function barHeight(col, cols, rows, settle) {
  const ordered = (col + 0.5) / cols;
  return Math.max(1, Math.floor((heights[col % heights.length] * (1 - settle) + ordered * settle) * (rows - 1)) + 1);
}

export function nextPosition(value, key) {
  if (key === 'Home') return 0;
  if (key === 'End') return 1;
  const step = key === 'ArrowRight' ? KEY_STEP : -KEY_STEP;
  return Math.max(0, Math.min(1, value + step));
}
