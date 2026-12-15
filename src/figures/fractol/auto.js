import { LIMIT_START, fitView, nextLimit, zoomAt } from './view.js';

const TARGET = { x: -0.125, y: 0.74 };
const BOX = { x: TARGET.x - 1.45, y: TARGET.y - 1.2, w: 2.9, h: 2.4 };
const NOTCH_SECONDS = 1.2;
const NOTCHES = 7;
const HOLD_NOTCHES = 3;

export function autoNotch(time) {
  const step = Math.floor(time / NOTCH_SECONDS) % (NOTCHES + 2 * HOLD_NOTCHES);
  return Math.max(0, Math.min(NOTCHES, step - HOLD_NOTCHES));
}

export function autoState(width, height, notch) {
  const base = fitView(width, height, BOX);
  const side = Math.min(width, height);
  const fx = width / side / 2;
  const fy = height / side / 2;
  let view = base;
  let limit = LIMIT_START;
  for (let n = 0; n < notch; n += 1) {
    view = zoomAt(view, fx, fy, 1);
    limit = nextLimit(limit, 1);
  }
  return { view, limit, side };
}
