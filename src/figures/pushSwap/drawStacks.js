import { colours, fillCell } from '../../lib/pixel.js';

const MOST_STRIDE = 4;

function barColour(highlighted, index, side) {
  if (highlighted) return colours.accent;
  if (index === 0) return colours.ink;
  return side ? colours.mid : colours.dark;
}

function isHovered(pointer, origin, half, y, stride) {
  return pointer.inside && pointer.col >= origin && pointer.col < origin + half && pointer.row >= y && pointer.row < y + stride;
}

function drawLabel(context, layout, bar, length, y) {
  const { cell } = layout;
  context.font = '10px monospace';
  context.fillStyle = colours.dark;
  context.fillText(String(bar.value), (bar.origin + length + 1) * cell + 3, y * cell + (layout.thickness * cell) / 2 + 4);
}

function drawBar(context, frame, layout, bar) {
  const length = Math.max(1, Math.round((bar.value / layout.size) * layout.available));
  const y = bar.index * layout.stride;
  const highlighted = isHovered(frame.pointer, bar.origin, layout.half, y, layout.stride) || layout.isSorted;
  const colour = barColour(highlighted, bar.index, bar.side);
  for (let row = y; row < y + layout.thickness; row += 1) {
    for (let x = 0; x < length; x += 1) fillCell(context, bar.origin + x + 1, row, layout.cell, colour);
  }
  drawLabel(context, layout, bar, length, y);
}

function drawEmptyStack(context, origin, half, cell) {
  for (let x = 1; x < half - 1; x += 1) fillCell(context, origin + x, 0, cell, colours.faint);
}

function drawStack(context, frame, layout, stack, side) {
  const origin = side * layout.half;
  stack.forEach((value, index) => drawBar(context, frame, layout, { value, index, side, origin }));
  if (!stack.length) drawEmptyStack(context, origin, layout.half, layout.cell);
}

export function drawStacks(context, frame, scene) {
  context.clearRect(0, 0, frame.width, frame.height);
  const half = Math.floor(frame.cols / 2);
  const stride = Math.max(1, Math.min(MOST_STRIDE, Math.floor(frame.rows / scene.size)));
  const layout = {
    half,
    stride,
    cell: frame.cell,
    size: scene.size,
    thickness: Math.max(1, stride - 1),
    available: Math.max(1, half - 4),
    isSorted: scene.isSorted,
  };
  [scene.a, scene.b].forEach((stack, side) => drawStack(context, frame, layout, stack, side));
}
