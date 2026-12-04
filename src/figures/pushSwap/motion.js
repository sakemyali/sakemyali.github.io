import { reducedMotion } from '../../lib/pixel.js';
import { cubicInOut } from '../../lib/motion.js';
import { placementOf } from './geometry.js';

const MOVE_MS = 190;
const FASTEST_MS = 80;
const GROW_MS = 240;

function keyOf(a, b) {
  return `${a.join()}|${b.join()}`;
}

function durationFor(waiting) {
  return Math.max(FASTEST_MS, MOVE_MS / (1 + 0.6 * waiting));
}

export function createMotion() {
  return { key: '', queue: [], step: null, finishAt: 0 };
}

function begin(motion, to, now) {
  const grow = !motion.step;
  const from = grow ? to : motion.step.to;
  const duration = reducedMotion() ? 0 : grow ? GROW_MS : durationFor(motion.queue.length);
  motion.step = { from, to, start: now, duration, grow };
}

function progressOf(step, now) {
  if (!step.duration) return 1;
  return Math.min(1, (now - step.start) / step.duration);
}

function follow(motion, a, b) {
  const key = keyOf(a, b);
  if (key === motion.key) return;
  motion.key = key;
  motion.queue.push(placementOf(a, b));
}

function settleFinish(motion, isSorted, now) {
  if (!isSorted) motion.finishAt = 0;
  else if (!motion.finishAt) motion.finishAt = now;
}

export function advance(motion, scene, now) {
  follow(motion, scene.a, scene.b);
  if (!motion.step) begin(motion, motion.queue.shift(), now);
  while (progressOf(motion.step, now) >= 1 && motion.queue.length) begin(motion, motion.queue.shift(), now);
  const t = progressOf(motion.step, now);
  const settled = t >= 1 && !motion.queue.length;
  settleFinish(motion, settled && scene.isSorted, now);
  return { step: motion.step, t: cubicInOut(t), settled, finishAt: motion.finishAt };
}
