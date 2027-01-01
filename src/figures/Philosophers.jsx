import { useCallback, useState } from 'react';
import { reducedMotion, usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { PresetChoice } from './PresetChoice.jsx';
import { drawTable, STATE_COLOURS } from './philosophers/drawTable.js';
import { clockAt, deathOf, RUNS } from './philosophers/replay.js';

const SMALL = { row: { cell: 5, height: 126 }, card: { cell: 6, height: 200 } };
const HERO_HEIGHT = 'clamp(252px, 34vw, 336px)';
const POST_HEIGHT = 168;
const CELLS = { across: 44, down: 42 };
const BOUND_MS = 500;
const FIRST_SHOWN = 1;
const NAMES = { scheduled: 'Schedule', ordered: 'Ordered forks' };
const PRESETS = RUNS.map((run, index) => ({ label: `${NAMES[run.strategy]}, ${run.timeToDie} ms`, value: index }));

function outcome(run) {
  const death = deathOf(run);
  return death ? `philosopher ${death.id} died at ${death.ms} ms` : 'all five survived';
}

function margin(run) {
  const percent = Math.round((run.timeToDie / BOUND_MS - 1) * 100);
  return percent ? `${percent} % above D*` : 'at D*';
}

function Table({ run, startedAt, small, height }) {
  const [mountedAt] = useState(() => performance.now());
  const start = startedAt ?? mountedAt;
  const draw = useCallback((context, frame) => {
    const clock = reducedMotion() ? run.end : clockAt(run, performance.now() - start);
    const cell = small ? small.cell : Math.max(1, Math.floor(Math.min(frame.width / CELLS.across, frame.height / CELLS.down)));
    drawTable(context, frame, { run, clock, cell, small: Boolean(small) });
  }, [run, start, small]);
  const { ref, pointer } = usePixelCanvas(draw);
  useStillRepaint(ref, draw, pointer);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Five philosophers around a table, replayed from a logged run. ${NAMES[run.strategy]}, time_to_die ${run.timeToDie} ms: ${outcome(run)}.`}
      className="block w-full"
      style={{ height: small ? small.height : height }}
    />
  );
}

function Readout({ run }) {
  const rows = [
    ['time_to_die', `${run.timeToDie} ms, ${margin(run)}`],
    ['This run', deathOf(run) ? outcome(run) : `${outcome(run)} (first ${run.end} ms shown)`],
    ['Runs survived', `${run.survived} of ${run.runs}`],
  ];
  return (
    <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-1 font-mono text-xs leading-relaxed">
      {rows.map(([term, value]) => (
        <div key={term} className="flex gap-2">
          <dt className="shrink-0 text-ink-soft">{term}</dt>
          <dd className="text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Legend() {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-ink-soft">
      {Object.entries(STATE_COLOURS).map(([state, colour]) => (
        <li key={state} className="flex items-center gap-2">
          <span className="inline-block h-[8px] w-[8px]" style={{ background: colour }} aria-hidden="true" />
          {state}
        </li>
      ))}
      <li>small squares: forks, black when held</li>
      <li>ring: time since the last meal, full at time_to_die</li>
    </ul>
  );
}

function Replay() {
  const [{ index, startedAt }, setShown] = useState({ index: FIRST_SHOWN });
  const run = RUNS[index];
  return (
    <figure className="m-0 w-full text-ink">
      <PresetChoice name="Run" presets={PRESETS} value={index} onChoose={(next) => setShown({ index: next, startedAt: performance.now() })} />
      <div className="mt-4">
        <Table run={run} startedAt={startedAt} height={HERO_HEIGHT} />
      </div>
      <Readout run={run} />
      <Legend />
      <figcaption className="mt-4 border-t border-line pt-3 font-mono text-xs leading-relaxed text-ink-soft">
        Fig. 01. Logged runs of five philosophers, eat 200 ms and sleep 200 ms, replayed four times slower.
      </figcaption>
    </figure>
  );
}

function PostFigure() {
  const run = RUNS[FIRST_SHOWN];
  return (
    <figure className="m-0 w-full">
      <Table run={run} height={POST_HEIGHT} />
      <Legend />
      <figcaption className="mt-3 font-mono text-[12px] leading-relaxed text-ink-soft">
        Fig. 01 · A logged run of the time-triggered schedule at {run.timeToDie} ms, four times slower.
      </figcaption>
    </figure>
  );
}

export default function Philosophers({ size = 'hero' }) {
  if (SMALL[size]) return <Table run={RUNS[FIRST_SHOWN]} small={SMALL[size]} />;
  return size === 'post' ? <PostFigure /> : <Replay />;
}
