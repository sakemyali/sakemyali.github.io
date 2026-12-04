import { CONTROL_KEYS } from './keys.js';
import { outcomeLine, solverLine } from './words.js';

function resultLine(game, solverCount, isSorted) {
  if (game.program && !game.playing) return solverLine(game, solverCount);
  if (isSorted && !game.program) return outcomeLine(game.count, solverCount);
  return '';
}

export function Caption({ game, solverCount, isSorted, message }) {
  const result = resultLine(game, solverCount, isSorted);
  return (
    <figcaption className="border-t border-line pt-3 font-mono text-xs text-ink-soft">
      {result && <p className="text-ink">{result}</p>}
      <p className={result ? 'mt-2' : ''}>
        Sort A with the smallest value at the top and leave B empty. Each button has a key; {CONTROL_KEYS.undo.toUpperCase()} undoes, {CONTROL_KEYS.shuffle.toUpperCase()} shuffles, {CONTROL_KEYS.showMe.toUpperCase()} shows the solver&rsquo;s answer for the same shuffle.
      </p>
      <p role="status" className="sr-only">{message}</p>
    </figcaption>
  );
}
