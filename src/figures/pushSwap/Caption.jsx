import { attemptLine, comparisonLine } from './game.js';

export function Caption({ game, planLength, isSorted }) {
  return (
    <figcaption className="mt-4 border-t border-line pt-3 font-mono text-xs text-ink-soft">
      <p>{attemptLine(game, planLength)}{comparisonLine(game, planLength, isSorted)}</p>
      <p className="mt-2">Sort A, smallest at the top. Leave B empty. Solve replays the same shuffle.</p>
    </figcaption>
  );
}
