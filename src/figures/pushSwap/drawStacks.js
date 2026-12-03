import { colours, fillCell } from '../../lib/pixel.js';

function barColour(highlighted, index, side) {
  if (highlighted) return colours.accent;
  if (index === 0) return colours.ink;
  return side ? colours.mid : colours.dark;
}

function isHovered(pointer, origin, half, y, stride) {
  return pointer.inside && pointer.col >= origin && pointer.col < origin + half && pointer.row >= y && pointer.row < y + stride;
}

function drawBar(context, frame, layout, bar) {
  const { cell, pointer } = frame;
  const length = Math.max(1, Math.round(bar.value / 8 * layout.available));
  const y = bar.index * layout.stride;
  const highlighted = isHovered(pointer, bar.origin, layout.half, y, layout.stride) || layout.isSorted;
  const colour = barColour(highlighted, bar.index, bar.side);
  for (let x = 0; x < length; x += 1) fillCell(context, bar.origin + x + 1, y, cell, colour);
  if (!layout.labelled) return;
  context.font = '10px monospace';
  context.fillStyle = colours.dark;
  context.fillText(String(bar.value), (bar.origin + length + 1) * cell + 3, y * cell + 10);
}

function drawEmptyStack(context, origin, half, cell) {
  for (let x = 1; x < half - 1; x += 1) fillCell(context, origin + x, 0, cell, colours.faint);
}

function drawStack(context, frame, layout, stack, side) {
  const origin = side * layout.half;
  stack.forEach((value, index) => drawBar(context, frame, layout, { value, index, side, origin }));
  if (!stack.length) drawEmptyStack(context, origin, layout.half, frame.cell);
}

export function drawStacks(context, frame, scene) {
  context.clearRect(0, 0, frame.width, frame.height);
  const half = Math.floor(frame.cols / 2);
  const layout = {
    half,
    available: Math.max(1, half - 2),
    stride: frame.rows >= 18 ? 2 : 1,
    isSorted: scene.isSorted,
    labelled: scene.size === 'hero',
  };
  [scene.a, scene.b].forEach((stack, side) => drawStack(context, frame, layout, stack, side));
}
