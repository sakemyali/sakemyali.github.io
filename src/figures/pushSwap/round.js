import { reducedMotion } from '../../lib/pixel.js';
import { attemptOf, newGame, replayingGame, shuffled, solvedGame, stoppedGame } from './game.js';

export function restartRound(round, nextSeed, nextSize) {
  round.setSeed(nextSeed);
  round.setSize(nextSize);
  round.setGame(newGame(shuffled(nextSeed, nextSize)));
}

export function shuffleRound(round, game, seed, size) {
  if (!game.playing) restartRound(round, seed + 1, size);
}

export function showMeUpdate(initial, plan) {
  return (game) => {
    if (game.playing) return stoppedGame(game);
    if (reducedMotion()) return solvedGame(initial, plan, attemptOf(game));
    return replayingGame(initial, attemptOf(game));
  };
}
