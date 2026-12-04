import { seeded } from '../../lib/pixel.js';
import { changes, operate, sorted } from './stacks.js';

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
  return { initial, a: initial, b: [], history: [], moves: [], count: 0, playing: false, index: 0, last: '', note: '', program: false, own: null };
}

export function solverDone(game, plan) {
  return game.program && game.index >= plan.length;
}

export function advanceProgram(game, plan) {
  const command = plan[game.index];
  if (!command) return { ...game, playing: false };
  const index = game.index + 1;
  return { ...game, ...operate(game.a, game.b, command), index, count: index, moves: [...game.moves, command], last: command, note: command, playing: game.playing && index < plan.length };
}

export function playStep(game, plan) {
  if (!game.playing) return game;
  return advanceProgram(game, plan);
}

export function playerMove(game, command) {
  if (game.program || !changes(game.a, game.b, command)) return game;
  const history = [...game.history, { a: game.a, b: game.b, last: game.last }];
  return { ...game, ...operate(game.a, game.b, command), history, moves: [...game.moves, command], count: game.count + 1, last: command, note: command };
}

export function canUndo(game) {
  return !game.program && game.history.length > 0;
}

export function undoMove(game) {
  if (!canUndo(game)) return game;
  const previous = game.history.at(-1);
  return { ...game, a: previous.a, b: previous.b, last: previous.last, history: game.history.slice(0, -1), moves: game.moves.slice(0, -1), count: game.count - 1, note: `Undid ${game.last}` };
}

export function solvedGame(initial, plan, own) {
  const result = plan.reduce((stacks, command) => operate(stacks.a, stacks.b, command), { a: initial, b: [] });
  return { ...newGame(initial), ...result, moves: plan, count: plan.length, index: plan.length, last: plan.at(-1) || '', program: true, own };
}

export function replayingGame(initial, own, playing = true) {
  return { ...newGame(initial), playing, program: true, own };
}

export function ownGame(game) {
  return game.own || newGame(game.initial);
}
