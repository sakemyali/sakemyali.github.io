import { useEffect, useMemo, useState } from 'react';
import { reducedMotion } from '../lib/pixel.js';
import { execute, revealedError, revealedOutput } from './shellPipeline/pipeline.js';
import { CommandForm, CommandPreview } from './shellPipeline/CommandLine.jsx';
import { Stages } from './shellPipeline/Stages.jsx';

const STAGE_MS = 260;
const MIN_HEIGHTS = { hero: 450, card: 200, row: 126 };

function useRevealedStages(result, run) {
  const [revealed, setRevealed] = useState(0);
  useEffect(() => {
    if (reducedMotion()) {
      setRevealed(result.stages.length);
      return undefined;
    }
    setRevealed(0);
    const timers = result.stages.map((_, index) => window.setTimeout(() => setRevealed(index + 1), STAGE_MS * (index + 1)));
    return () => timers.forEach(window.clearTimeout);
  }, [result, run]);
  return revealed;
}

function Caption() {
  return (
    <figcaption className="mt-auto border-t border-line pt-4 text-xs text-ink-soft">
      <p className="label">A line → tokens → commands → pipe</p>
      <p className="mt-3">Simulated commands: echo, cat, wc, rev, tr. Quotes keep words together.</p>
      <p className="mt-2 font-mono">Try: cat sample.txt | tr a-z A-Z | rev</p>
    </figcaption>
  );
}

export default function ShellPipeline({ size = 'hero' }) {
  const [line, setLine] = useState('echo hi | wc -c');
  const [run, setRun] = useState(0);
  const result = useMemo(() => execute(line), [line]);
  const revealed = useRevealedStages(result, run);

  return (
    <figure className="m-0 flex w-full flex-col text-ink" style={{ minHeight: MIN_HEIGHTS[size] ?? MIN_HEIGHTS.row }}>
      {size === 'row' ? <CommandPreview line={line} /> : <CommandForm line={line} onChange={setLine} onRun={() => setRun((count) => count + 1)} />}
      <Stages size={size} result={result} revealed={revealed} output={revealedOutput(result, revealed)} error={revealedError(result, revealed)} />
      {size === 'hero' && <Caption />}
    </figure>
  );
}
