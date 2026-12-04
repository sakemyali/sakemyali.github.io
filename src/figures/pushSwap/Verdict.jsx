import { describeOperation, outcomeLine, solverLine } from './words.js';

const HINT = 'Click or tap the top bar of a stack to push it across, or use the moves around the stacks.';

function Line({ strong, children }) {
  return (
    <p className={`m-0 flex min-h-10 items-center font-mono text-xs ${strong ? 'text-ink' : 'text-ink-soft'}`}>
      <span>{strong && <span aria-hidden="true" className="mr-2 inline-block h-2 w-2 bg-accent" />}{children}</span>
    </p>
  );
}

function hintText(game, preview) {
  const command = preview || (game.program ? '' : game.last);
  if (command) return `${command}: ${describeOperation(command)}`;
  return HINT;
}

export function Verdict({ game, done, finished, target, preview }) {
  if (done) return <Line strong>{solverLine(game, target)}</Line>;
  if (finished && target) return <Line strong>{outcomeLine(game.count, target)}</Line>;
  return <Line>{hintText(game, preview)}</Line>;
}
