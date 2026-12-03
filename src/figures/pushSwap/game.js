import { seeded } from '../../lib/pixel.js';
import { operate, sorted } from './stacks.js';

export function shuffled(seed) {
  const random = seeded(seed);
  const values = Array.from({ length: 8 }, (_, index) => index + 1);
  for (let i = values.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  if (sorted(values)) [values[0], values[1]] = [values[1], values[0]];
  return values;
}

export function newGame(a) {
  return { a, b: [], count: 0, playing: false, index: 0, last: '', program: false, attempt: null };
}

export function playStep(game, plan) {
  if (!game.playing) return game;
  const command = plan[game.index];
  if (!command) return { ...game, playing: false };
  return { ...game, ...operate(game.a, game.b, command), index: game.index + 1, count: game.count + 1, last: command, playing: game.index + 1 < plan.length };
}

export function playerMove(game, command, initial) {
  const start = game.program ? newGame(initial) : game;
  return { ...start, ...operate(start.a, start.b, command), count: start.count + 1, last: command };
}

export function solvedGame(initial, plan, attempt) {
  const result = plan.reduce((stacks, command) => operate(stacks.a, stacks.b, command), { a: initial, b: [] });
  return { ...newGame(initial), ...result, count: plan.length, index: plan.length, last: plan.at(-1) || '', program: true, attempt };
}

export function replayingGame(initial, attempt) {
  return { ...newGame(initial), playing: true, program: true, attempt };
}

export function stoppedGame(game) {
  return { ...game, playing: false };
}

export function attemptLine(game, planLength) {
  if (game.program) return `Your attempt: ${game.attempt} moves · Program: ${planLength} moves`;
  return `Your moves: ${game.count} · Program: ${planLength}`;
}

export function comparisonLine(game, planLength, isSorted) {
  if (!isSorted || game.program) return '';
  if (game.count === planLength) return ' · Matched the program';
  const direction = game.count < planLength ? 'fewer' : 'more';
  return ` · ${Math.abs(game.count - planLength)} ${direction} moves`;
}
