import { moves } from './words.js';

export function Counter({ game, solverCount, isSorted }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
      <output aria-live="off">{moves(game.count)}{game.last ? ` · ${game.last}` : ''}{isSorted ? ' · sorted' : ''}</output>
      <span className="text-ink-soft">solver: {moves(solverCount)} for this shuffle</span>
    </p>
  );
}
