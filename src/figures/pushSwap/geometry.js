export const CELL = 9;
export const LEAD = 26;

const ROWS = 36;
const MOST_STRIDE = 5;
const STACK_SHARE = 5 / 13;

export function strideFor(size) {
  return Math.min(MOST_STRIDE, Math.floor(ROWS / size));
}

export function stageHeight(size) {
  return (size * strideFor(size) - 1) * CELL;
}

export function regionsFor(width) {
  const stack = Math.round(width * STACK_SHARE);
  return [{ x: 0, width: stack }, { x: width - stack, width: stack }];
}

export function barCells(value, size, region) {
  const most = Math.max(1, Math.floor((region.width - LEAD) / CELL));
  return Math.max(1, Math.round((value / size) * most));
}

export function placementOf(a, b) {
  const placement = new Map();
  a.forEach((value, index) => placement.set(value, { side: 0, index }));
  b.forEach((value, index) => placement.set(value, { side: 1, index }));
  return placement;
}

export function topHit(point, width, size, stacks) {
  const thickness = (strideFor(size) - 1) * CELL;
  if (point.y < 0 || point.y >= thickness) return null;
  const [a, b] = regionsFor(width);
  if (stacks.a.length && point.x >= a.x && point.x < a.x + a.width) return 'pb';
  if (stacks.b.length && point.x >= b.x && point.x < b.x + b.width) return 'pa';
  return null;
}
