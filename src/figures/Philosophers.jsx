import { useCallback, useState } from 'react';
import { reducedMotion, usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { PresetChoice } from './PresetChoice.jsx';
import { drawTable, STATE_COLOURS } from './philosophers/drawTable.js';
import { clockAt, deathOf, RUNS } from './philosophers/replay.js';

const SMALL = { row: { cell: 5, height: 126 }, card: { cell: 6, height: 200 } };
const CELLS_ACROSS = 44;
const BOUND_MS = 500;
const FIRST_SHOWN = 1;
const NAMES = { scheduled: 'Schedule', ordered: 'Ordered forks' };
const PRESETS = RUNS.map((run, index) => ({ label: `${NAMES[run.strategy]}, ${run.timeToDie} ms`, value: index }));

function outcome(run) {
  const death = deathOf(run);
  return death ? `philosopher ${death.id} died at ${death.ms} ms` : 'all five survived, 20 meals each';
}

function Table({ run, startedAt = 0, small }) {
  const draw = useCallback((context, frame) => {
    const clock = reducedMotion() ? run.end : clockAt(run, performance.now() - startedAt);
    const cell = small ? small.cell : Math.max(1, Math.floor(frame.width / CELLS_ACROSS));
    drawTable(context, frame, { run, clock, cell, small: Boolean(small) });
  }, [run, startedAt, small]);
  const { ref, pointer } = usePixelCanvas(draw);
  useStillRepaint(ref, draw, pointer);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Five philosophers around a table, replayed from a logged run. ${NAMES[run.strategy]}, time_to_die ${run.timeToDie} ms: ${outcome(run)}.`}
      className="block w-full"
      style={small ? { height: small.height } : { aspectRatio: '1' }}
    />
  );
}

function Readout({ run }) {
  const rows = [
    ['time_to_die', `${run.timeToDie} ms, ${Math.round((run.timeToDie / BOUND_MS - 1) * 100)} % above D*`],
    ['This run', deathOf(run) ? outcome(run) : `${outcome(run)} (first ${run.end} ms shown)`],
    ['Same setting', `${run.survived} of ${run.runs} runs survived`],
  ];
  return (
    <dl className="space-y-2 font-mono text-xs leading-relaxed">
      {rows.map(([term, value]) => (
        <div key={term} className="flex flex-wrap gap-x-3">
          <dt className="text-ink-soft">{term}</dt>
          <dd className="text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-ink-soft">
      {Object.entries(STATE_COLOURS).map(([state, colour]) => (
        <li key={state} className="flex items-center gap-2">
          <span className="inline-block h-[8px] w-[8px]" style={{ background: colour }} aria-hidden="true" />
          {state}
        </li>
      ))}
      <li>small squares are forks, black when held</li>
    </ul>
  );
}

function Replay() {
  const [{ index, startedAt }, setShown] = useState({ index: FIRST_SHOWN, startedAt: 0 });
  const run = RUNS[index];
  return (
    <figure className="m-0 w-full text-ink">
      <div className="grid gap-7 md:grid-cols-[minmax(0,480px)_minmax(0,1fr)]">
        <Table run={run} startedAt={startedAt} />
        <div className="flex min-w-0 flex-col gap-5">
          <PresetChoice name="Run" presets={PRESETS} value={index} onChoose={(next) => setShown({ index: next, startedAt: performance.now() })} />
          <Readout run={run} />
          <Legend />
        </div>
      </div>
      <figcaption className="mt-4 border-t border-line pt-3 font-mono text-xs leading-relaxed text-ink-soft">
        Fig. 01. Logged runs of five philosophers, eat 200 ms and sleep 200 ms, replayed four times slower, where each ring fills with the time since the last meal and is full at time_to_die.
      </figcaption>
    </figure>
  );
}

function PostFigure() {
  const run = RUNS[FIRST_SHOWN];
  return (
    <figure className="m-0 w-full">
      <Table run={run} />
      <figcaption className="mt-3 font-mono text-[12px] leading-relaxed text-ink-soft">
        Fig. 01 · A logged run of the time-triggered schedule at {run.timeToDie} ms, four times slower. Each ring fills with the time since the last meal and is full at time_to_die.
      </figcaption>
    </figure>
  );
}

export default function Philosophers({ size = 'hero' }) {
  if (SMALL[size]) return <Table run={RUNS[FIRST_SHOWN]} small={SMALL[size]} />;
  return size === 'post' ? <PostFigure /> : <Replay />;
}
