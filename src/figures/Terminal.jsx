import { useCallback, useEffect, useRef, useState } from 'react';
import { reducedMotion, usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { PresetChoice } from './PresetChoice.jsx';
import { heroCell } from './terminal/areas.js';
import { CLUSTERS, seatOf, seatsOf } from './terminal/cluster.js';
import { drawJaponette } from './terminal/paint.js';
import { demoRuns, resultLine, runCommand, START_VIEW } from './terminal/picture.js';
import { HELP, ME } from './terminal/samples.js';
import { loopAt, planTrip, STILL_TICK, stripLayout, TICK_MS } from './terminal/strip.js';
import { COMMANDS, START_WIRE } from './terminal/trace.js';

const SMALL = { row: { cell: 5, height: 126 }, card: { cell: 6, height: 200 } };
const PRESETS = COMMANDS.map((command) => ({ label: command, value: command }));
const FAULTS = [{ key: 'rejectToken', label: '401 on the next request' }, { key: 'rateLimit', label: '429 on the next request' }];
const MOVES = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
const DEMO_RUNS = demoRuns();
const RESTING = { command: 'cluster c1', steps: [], note: '', failure: null, line: resultLine('cluster c1', START_VIEW), from: START_VIEW, to: START_VIEW };
const HELP_TEXT = ['japonette, a small CLI for the 42 API', '', ...HELP.map(([usage, words]) => (words ? `${usage}\n  ${words}` : usage))].join('\n');

function describe(view) {
  if (view.kind === 'campus') return 'Three clusters of the sample campus drawn small, each with a bar of how many seats are taken.';
  if (view.kind === 'logtime') return `Logtime for ${ME} as a bar chart, one column of cells a day.`;
  return `Seat map of cluster ${view.cluster} seen from above. Arrow keys move between seats.`;
}

function seatWords(view, cursor) {
  if (view.kind !== 'map' || !cursor) return '';
  const seat = seatsOf(view.cluster).find((item) => item.row === cursor.row && item.post === cursor.post);
  return seat ? `${seat.host} · ${seat.login ?? (seat.state === 'empty' ? 'empty' : 'taken')}` : '';
}

function moved(cursor, view, key) {
  const { rows, posts } = CLUSTERS[view.cluster];
  const start = cursor ?? (seatOf(ME).cluster === view.cluster ? seatOf(ME) : { row: 1, post: 1 });
  if (!cursor) return { row: start.row, post: start.post };
  const [down, across] = MOVES[key];
  return { row: Math.min(rows, Math.max(1, start.row + down)), post: Math.min(posts, Math.max(1, start.post + across)) };
}

function Faults({ wire, onChange }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {FAULTS.map((fault) => (
        <label key={fault.key} className="label flex cursor-pointer items-center gap-2 text-ink-soft">
          <input type="checkbox" checked={wire[fault.key]} onChange={(event) => onChange(fault.key, event.target.checked)} className="h-4 w-4 accent-ink" />
          {fault.label}
        </label>
      ))}
    </div>
  );
}

function Status({ run, done, seat }) {
  return (
    <div className="min-h-[3rem] font-mono text-xs leading-relaxed">
      <output aria-live="polite" aria-label="Result" className="block break-words text-ink">{done ? run.line : `${run.command} …`}</output>
      {done && run.note && <p className="break-words text-ink-soft">↳ {run.note}</p>}
      <p className="text-ink-soft" aria-live="polite">{seat}</p>
    </div>
  );
}

function Caption() {
  return (
    <figcaption className="mt-4 flex flex-wrap items-start justify-between gap-x-8 gap-y-3 border-t border-line pt-3">
      <span className="label text-ink-soft">Pick a command or point at a seat · sample data</span>
      <span className="max-w-xl font-mono text-xs leading-relaxed text-ink-soft">Orange seats are friends and the ink seat with a light centre is {ME}. The orange cell is the client secret, kept in the Worker.</span>
    </figcaption>
  );
}

function useRun() {
  const [state, setState] = useState({ view: START_VIEW, wire: START_WIRE, run: RESTING, id: 0, startedAt: 0 });
  function go(command) {
    const startedAt = performance.now();
    setState((current) => {
      const next = runCommand(current.view, current.wire, command);
      return { view: next.run.to, wire: next.wire, run: next.run, id: current.id + 1, startedAt };
    });
  }
  function setFault(key, on) {
    setState((current) => ({ ...current, wire: { ...current.wire, [key]: on } }));
  }
  return { ...state, go, setFault };
}

function Hero() {
  const { wire, run, id, startedAt, go, setFault } = useRun();
  const [cursor, setCursor] = useState(null);
  const [revealed, setRevealed] = useState(0);
  const cache = useRef({ key: '', plan: null, runId: 0 });
  cache.current.runId = id;

  const draw = useCallback((context, frame) => {
    const tick = reducedMotion() ? STILL_TICK : Math.floor((performance.now() - startedAt) / TICK_MS);
    drawJaponette(context, frame, { cell: heroCell(frame.width), run, labels: true, tick, cache: cache.current, cursor, pointer: frame.pointer });
  }, [run, startedAt, cursor]);
  const { ref, pointer } = usePixelCanvas(draw, { cell: 10 });
  useStillRepaint(ref, draw, pointer);

  useEffect(() => {
    const width = ref.current?.getBoundingClientRect().width ?? 0;
    const total = planTrip(stripLayout(Math.floor(width / heroCell(width))), run.steps).total;
    const timer = window.setTimeout(() => setRevealed(id), reducedMotion() ? 0 : total * TICK_MS);
    return () => window.clearTimeout(timer);
  }, [id, run, ref]);

  function choose(command) {
    setCursor(null);
    go(command);
  }

  function walk(event) {
    if (event.key === 'Escape') setCursor(null);
    if (!MOVES[event.key] || run.to.kind !== 'map') return;
    event.preventDefault();
    setCursor((current) => moved(current, run.to, event.key));
  }

  return (
    <figure className="m-0 w-full text-ink">
      <canvas ref={ref} tabIndex={0} role="img" aria-label={describe(run.to)} onKeyDown={walk} onBlur={() => setCursor(null)} className="block w-full focus-visible:outline-2 focus-visible:outline-ink" style={{ height: 'clamp(380px, 40vw, 440px)' }} />
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <PresetChoice name="Command" presets={PRESETS} value={run.command} onChoose={choose} />
          <Faults wire={wire} onChange={setFault} />
        </div>
        <div className="min-w-0">
          <Status run={run} done={revealed === id} seat={seatWords(run.to, cursor)} />
          <details className="mt-2">
            <summary className="label cursor-pointer text-ink-soft hover:text-ink">help</summary>
            <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink-soft">{HELP_TEXT}</pre>
          </details>
        </div>
      </div>
      <Caption />
    </figure>
  );
}

function Loop({ size }) {
  const spec = SMALL[size] ?? SMALL.card;
  const cache = useRef({ key: '', plan: null, runId: 0, cols: 0, plans: [] });

  const draw = useCallback((context, frame) => {
    const cols = Math.floor(frame.width / spec.cell);
    if (cache.current.cols !== cols) {
      const strip = stripLayout(cols);
      cache.current.cols = cols;
      cache.current.plans = DEMO_RUNS.map((demo) => planTrip(strip, demo.steps));
    }
    const still = reducedMotion() || frame.time === undefined;
    const place = still ? { index: 1, tick: STILL_TICK } : loopAt(cache.current.plans, Math.floor((frame.time * 1000) / TICK_MS));
    cache.current.runId = place.index;
    drawJaponette(context, frame, { cell: spec.cell, run: DEMO_RUNS[place.index], labels: size === 'card', small: true, tick: place.tick, cache: cache.current });
  }, [spec.cell, size]);
  const { ref, pointer } = usePixelCanvas(draw, { cell: spec.cell });
  useStillRepaint(ref, draw, pointer);

  return <canvas ref={ref} className="block w-full" style={{ height: spec.height }} role="img" aria-label="A 42 cluster seen from above in cells, with a request packet travelling from the CLI to the 42 API and back above it" />;
}

export default function Terminal({ size = 'hero' }) {
  return size === 'hero' ? <Hero /> : <Loop size={size} />;
}
