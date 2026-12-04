import { seeded } from '../../lib/pixel.js';
import { operate, sorted } from './stacks.js';

export const SIZES = [5, 8, 12];

export function shuffled(seed, size) {
  const random = seeded(seed);
  const values = Array.from({ length: size }, (_, index) => index + 1);
  for (let i = values.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  if (sorted(values)) [values[0], values[1]] = [values[1], values[0]];
  return values;
}

export function newGame(initial) {
  return { initial, a: initial, b: [], history: [], count: 0, playing: false, index: 0, last: '', note: '', program: false, attempt: null };
}

export function playStep(game, plan) {
  if (!game.playing) return game;
  const command = plan[game.index];
  if (!command) return { ...game, playing: false };
  return { ...game, ...operate(game.a, game.b, command), index: game.index + 1, count: game.count + 1, last: command, playing: game.index + 1 < plan.length };
}

export function playerMove(game, command) {
  const start = game.program ? newGame(game.initial) : game;
  const history = [...start.history, { a: start.a, b: start.b, last: start.last }];
  return { ...start, ...operate(start.a, start.b, command), history, count: start.count + 1, last: command, note: command };
}

export function canUndo(game) {
  return !game.program && !game.playing && game.history.length > 0;
}

export function undoMove(game) {
  if (!canUndo(game)) return game;
  const previous = game.history.at(-1);
  return { ...game, a: previous.a, b: previous.b, last: previous.last, history: game.history.slice(0, -1), count: game.count - 1, note: `Undid ${game.last}` };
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

export function attemptOf(game) {
  if (game.program) return game.attempt;
  return game.count;
}
