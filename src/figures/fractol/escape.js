export const JULIA_C = { x: -0.745429, y: 0.05 };

export function mandelbrot(cx, cy, limit) {
  let zx = 0;
  let zy = 0;
  let i = 0;
  while (++i < limit) {
    const next = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = next;
    if (zx * zx + zy * zy >= Number.MAX_VALUE) break;
  }
  return i;
}

export function julia(x, y, limit, cx = JULIA_C.x, cy = JULIA_C.y) {
  let zx = x;
  let zy = y;
  let i = 0;
  while (++i < limit) {
    const previous = zx;
    zx = zx * zx - zy * zy + cx;
    zy = 2 * zy * previous + cy;
    if (zx * zx + zy * zy >= Number.MAX_VALUE) break;
  }
  return i;
}

export function burningShip(cx, cy, limit) {
  let zx = 0;
  let zy = 0;
  let i = 0;
  while (++i < limit) {
    const next = zx * zx - zy * zy + cx;
    zy = Math.abs(2 * zx * zy) + cy;
    zx = Math.abs(next);
    if (zx * zx + zy * zy >= Number.MAX_VALUE) break;
  }
  return i;
}

export const SETS = { mandelbrot, julia, burningShip };

export function fillCounts(counts, grid, view, set, limit) {
  const { cols, rows, cell, side } = grid;
  const iterate = SETS[set];
  const step = view.span / side;
  for (let row = 0; row < rows; row += 1) {
    const y = view.y + (row + 0.5) * cell * step;
    for (let col = 0; col < cols; col += 1) counts[row * cols + col] = iterate(view.x + (col + 0.5) * cell * step, y, limit);
  }
  return counts;
}
