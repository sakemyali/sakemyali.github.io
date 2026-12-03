const NOTCH = 'polygon(4px 0,calc(100% - 4px) 0,calc(100% - 4px) 4px,100% 4px,100% calc(100% - 4px),calc(100% - 4px) calc(100% - 4px),calc(100% - 4px) 100%,4px 100%,4px calc(100% - 4px),0 calc(100% - 4px),0 4px,4px 4px)';

const FACTOR_INPUTS = [
  { key: 'R', label: 'Rainfall', min: 0, max: 400, step: 10 },
  { key: 'K', label: 'Soil', min: 0, max: 0.6, step: 0.01 },
  { key: 'C', label: 'Cover', min: 0, max: 1, step: 0.01 },
  { key: 'P', label: 'Practice', min: 0, max: 1, step: 0.01 },
];

function FactorSlider({ input, value, onChange }) {
  const { key, label, min, max, step } = input;
  return <label className="block min-w-0"><span className="label mb-3 flex justify-between gap-2"><span>{key} · {label}</span><span>{value}</span></span><input className="terrain-factor" aria-label={`${key}: ${label}, illustrative factor`} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(key, Number(event.target.value))} /></label>;
}

export function FactorPanel({ estimate, slopeFactor, cellCount, factors, onFactorChange, onReset }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-5">
      <div><p className="label text-ink-soft">Illustrative erosion estimate</p><p className="mt-2 font-mono text-sm">A = R · K · LS · C · P</p><output className="mt-3 block font-mono text-5xl tabular-nums" aria-live="polite">{estimate.toFixed(2)}</output><p className="label mt-2 text-ink-soft">LS {slopeFactor.toFixed(3)} · {cellCount} field cells</p></div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-5">
        {FACTOR_INPUTS.map((input) => <FactorSlider key={input.key} input={input} value={factors[input.key]} onChange={onFactorChange} />)}
      </div>
      <button type="button" onClick={onReset} className="self-start bg-ink px-4 py-2 font-mono text-xs text-page" style={{ clipPath: NOTCH }}>Reset field</button>
    </div>
  );
}
