import { useCallback, useRef, useState } from 'react';
import { reducedMotion, usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { PresetChoice } from './PresetChoice.jsx';
import { drawSettling, METHOD_COLOURS, REFERENCE_COLOUR } from './settling/drawSettling.js';
import { meanAt, REFERENCE, REFERENCE_ERROR, SECONDS, SETUP_SECONDS } from './settling/means.js';

const SLOWDOWN = 4;
const MAX_FRAME_SECONDS = 0.1;
const SMALL = { row: { cell: 5, height: 126 } };
const HEIGHT = 'clamp(216px, 30vw, 296px)';
const TERMS = { plain: 'Plain', classical: 'Classical', network: 'Network added' };
const VIEWS = [
  { names: ['plain', 'classical'], reach: 0.004, shown: 'plain simulation and for classical controls' },
  { names: ['classical', 'network'], reach: 0.0004, shown: 'classical controls with and without the network' },
];
const FIRST_SHOWN = { index: 0 };
const PRESETS = [
  { label: 'Plain and classical', value: 0 },
  { label: 'Adding the network', value: 1 },
];

function estimate(mean) {
  if (!mean) return '…';
  const price = (REFERENCE + mean.offset).toFixed(5);
  return mean.error === null ? price : `${price} ± ${mean.error.toFixed(6)}`;
}

function advance(scene, shown, time) {
  if (scene.shown !== shown) Object.assign(scene, { shown, clock: 0, time });
  scene.clock = Math.min(SECONDS, scene.clock + Math.min(MAX_FRAME_SECONDS, time - scene.time) / SLOWDOWN);
  scene.time = time;
  return scene.clock;
}

function Plot({ shown, small, onClock }) {
  const scene = useRef({});
  const view = VIEWS[shown.index];
  const draw = useCallback((context, frame) => {
    const clock = reducedMotion() ? SECONDS : advance(scene.current, shown, frame.time);
    drawSettling(context, frame, { ...view, clock, cell: small?.cell ?? (frame.width < 400 ? 6 : 8), small: Boolean(small) });
    onClock?.(clock);
  }, [shown, view, small, onClock]);
  const { ref, pointer } = usePixelCanvas(draw);
  useStillRepaint(ref, draw, pointer);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`The price estimate against GPU time for ${view.shown}, on an axis of ±${view.reach} around the reference price.`}
      className="block w-full"
      style={{ height: small ? small.height : HEIGHT }}
    />
  );
}

function Readout({ names, clock }) {
  const rows = [
    ...names.map((name) => ({ term: TERMS[name], colour: METHOD_COLOURS[name], value: estimate(meanAt(name, clock)) })),
    { term: 'Reference', colour: REFERENCE_COLOUR, value: estimate({ offset: 0, error: REFERENCE_ERROR }) },
  ];
  return (
    <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-1 font-mono text-xs leading-relaxed">
      {rows.map(({ term, colour, value }) => (
        <div key={term} className="flex gap-2">
          <dt className="flex shrink-0 items-baseline gap-2 text-ink-soft">
            <span className="inline-block h-[8px] w-[8px]" style={{ background: colour }} aria-hidden="true" />
            {term}
          </dt>
          <dd className="min-w-[18ch] text-ink">{value}</dd>
        </div>
      ))}
      <div className="flex gap-2">
        <dt className="shrink-0 text-ink-soft">GPU time</dt>
        <dd className="text-ink">{clock.toFixed(2)} s</dd>
      </div>
    </dl>
  );
}

function Replay() {
  const [shown, setShown] = useState(FIRST_SHOWN);
  const [clock, setClock] = useState(() => (reducedMotion() ? SECONDS : 0));
  return (
    <figure className="m-0 w-full text-ink">
      <PresetChoice name="Compare" presets={PRESETS} value={shown.index} onChoose={(index) => setShown({ index })} />
      <div className="mt-4">
        <Plot shown={shown} onClock={setClock} />
      </div>
      <Readout names={VIEWS[shown.index].names} clock={clock} />
      <figcaption className="mt-4 border-t border-line pt-3 font-mono text-xs leading-relaxed text-ink-soft">
        Fig. 01. One option (case B in the post) priced by simulation: the average of the recorded runs so far, against GPU time, four times slower. Reference: a much longer run, the pale line under the others. The second view is ten times closer. What counts is the standard error (±), which here ends about the same with and without the network. That the network ends on the line is chance, and the reference&apos;s own ± is too large to measure it. The network&apos;s setup, {SETUP_SECONDS.toFixed(1)} s to train it and compute its mean, is not in the time.
      </figcaption>
    </figure>
  );
}

export default function Settling({ size = 'hero' }) {
  if (SMALL[size]) return <Plot shown={FIRST_SHOWN} small={SMALL[size]} />;
  return <Replay />;
}
