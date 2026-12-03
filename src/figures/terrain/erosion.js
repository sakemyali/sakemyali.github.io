import { elevation } from './elevation.js';

export const INITIAL_FACTORS = { R: 180, K: 0.28, C: 0.35, P: 0.6 };

function cellSlope(key) {
  const [x, y] = key.split(',').map(Number);
  const dx = (elevation(x + 1, y) - elevation(x - 1, y)) / 2;
  const dy = (elevation(x, y + 1) - elevation(x, y - 1)) / 2;
  const sine = Math.sin(Math.atan(Math.hypot(dx, dy) * 1.8));
  return 65.41 * sine * sine + 4.56 * sine + 0.065;
}

export function slopeLength(cells) {
  if (!cells.size) return 0;
  let slope = 0;
  cells.forEach((key) => {
    slope += cellSlope(key);
  });
  return Math.pow(Math.sqrt(cells.size) * 14 / 22.13, 0.4) * slope / cells.size;
}

export function soilLoss(factors, slopeFactor) {
  return factors.R * factors.K * slopeFactor * factors.C * factors.P;
}
