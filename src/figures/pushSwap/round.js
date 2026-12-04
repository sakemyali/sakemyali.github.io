import { reducedMotion } from '../../lib/pixel.js';
import { createMotion } from './motion.js';
import { advanceProgram, newGame, ownGame, replayingGame, shuffled, solvedGame, solverDone } from './game.js';

export function restartRound(round, nextSeed, nextSize) {
  round.setSeed(nextSeed);
  round.setMotion(createMotion());
  round.setGame(newGame(shuffled(nextSeed, nextSize)));
}

export function shuffleRound(round, game, seed, size) {
  if (!game.playing) restartRound(round, seed + 1, size);
}

function startSolver(own, plan) {
  if (reducedMotion()) return solvedGame(own.initial, plan, own);
  return replayingGame(own.initial, own);
}

export function showMeUpdate(plan) {
  return (game) => {
    if (!game.program) return startSolver(game, plan);
    if (solverDone(game, plan)) return startSolver(ownGame(game), plan);
    return { ...game, playing: !game.playing };
  };
}

export function stepUpdate(plan) {
  return (game) => {
    const paused = game.program ? { ...game, playing: false } : replayingGame(game.initial, game, false);
    if (solverDone(paused, plan)) return paused;
    return advanceProgram(paused, plan);
  };
}

export function stopUpdate(game) {
  if (!game.program) return game;
  return ownGame(game);
}
