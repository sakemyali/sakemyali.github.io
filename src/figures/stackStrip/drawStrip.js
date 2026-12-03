import { colours, fillCell } from '../../lib/pixel.js';
import { barHeight, settleAmount } from './bars.js';

function levelColour(level, bar, settle) {
  if (level === bar - 1 && settle > 0.55) return colours.accent;
  const shade = level / Math.max(1, bar - 1);
  if (shade > 0.65) return colours.ink;
  if (shade > 0.3) return colours.dark;
  return colours.mid;
}

function drawColumn(context, frame, col, settle) {
  const { cols, rows, cell } = frame;
  const bar = barHeight(col, cols, rows, settle);
  for (let level = 0; level < bar; level += 1) fillCell(context, col, rows - 1 - level, cell, levelColour(level, bar, settle));
}

export function drawStrip(context, frame, scene) {
  const { width, height, cols, pointer } = frame;
  context.clearRect(0, 0, width, height);
  const active = pointer.inside || scene.focus;
  const centre = pointer.inside ? pointer.col : Math.floor(scene.position * (cols - 1));
  const reach = Math.max(3, Math.min(9, cols / 5));
  for (let col = 0; col < cols; col += 1) drawColumn(context, frame, col, settleAmount(col, centre, reach, active));
}
