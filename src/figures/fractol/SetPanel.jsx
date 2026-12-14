import { Notch } from '../../ui/index.js';
import { PresetChoice } from '../PresetChoice.jsx';
import { JULIA_C } from './escape.js';
import { LAUNCH, toPlane } from './view.js';

const SET_CHOICES = [
  { value: 'mandelbrot', label: 'Mandelbrot' },
  { value: 'julia', label: 'Julia' },
  { value: 'burningShip', label: 'Burning Ship' },
];

function signed(value, digits) {
  return `${value < 0 ? '−' : ''}${Math.abs(value).toFixed(digits)}`;
}

const FORMULAS = {
  mandelbrot: 'z ← z² + c, z₀ = 0',
  julia: `z ← z² + c, z₀ = pixel, c = ${signed(JULIA_C.x, 6)} + ${signed(JULIA_C.y, 2)}i`,
  burningShip: 'z ← (|x| + i|y|)² + c, z₀ = 0',
};

function magnification(span) {
  const factor = LAUNCH.span / span;
  return factor < 100 ? factor.toFixed(2) : Math.round(factor).toLocaleString('en-US');
}

function centre(view) {
  const point = toPlane(view, 0.5, 0.5);
  const sign = point.y < 0 ? '−' : '+';
  return `${signed(point.x, 4)} ${sign} ${Math.abs(point.y).toFixed(4)}i`;
}

export function SetPanel({ set, state, onSet, onZoom, onReset }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-5">
      <div>
        <p className="label text-ink-soft">Zoom</p>
        <output className="mt-2 block font-mono text-5xl tabular-nums" aria-live="polite">{magnification(state.view.span)}x</output>
        <p className="label mt-2 normal-case text-ink-soft">centre {centre(state.view)}</p>
      </div>
      <div>
        <p className="label mb-2">Set</p>
        <PresetChoice name="Set" presets={SET_CHOICES} value={set} onChoose={onSet} />
        <p className="mt-3 font-mono text-sm">{FORMULAS[set]}</p>
      </div>
      <span className="flex flex-wrap items-center gap-3">
        <Notch size="sm" tone="ink" onClick={() => onZoom(1)}>Zoom in</Notch>
        <Notch size="sm" tone="ink" onClick={() => onZoom(-1)}>Zoom out</Notch>
        <Notch size="sm" tone="pale" onClick={onReset}>Reset</Notch>
      </span>
    </div>
  );
}
