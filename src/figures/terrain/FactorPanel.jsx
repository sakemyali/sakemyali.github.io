import { PresetChoice } from '../PresetChoice.jsx';
const NOTCH = 'polygon(4px 0,calc(100% - 4px) 0,calc(100% - 4px) 4px,100% 4px,100% calc(100% - 4px),calc(100% - 4px) calc(100% - 4px),calc(100% - 4px) 100%,4px 100%,4px calc(100% - 4px),0 calc(100% - 4px),0 4px,4px 4px)';

const FACTOR_CHOICES = [
  { key: 'R', label: 'Rainfall', presets: [{ label: 'Dry', value: 60 }, { label: 'Moderate', value: 180 }, { label: 'Wet', value: 300 }, { label: 'Storm', value: 400 }] },
  { key: 'K', label: 'Soil', presets: [{ label: 'Sandy', value: 0.1 }, { label: 'Loam', value: 0.28 }, { label: 'Silt', value: 0.45 }] },
  { key: 'C', label: 'Cover', presets: [{ label: 'Forest', value: 0.05 }, { label: 'Crops', value: 0.35 }, { label: 'Bare', value: 1 }] },
  { key: 'P', label: 'Practice', presets: [{ label: 'Terraced', value: 0.2 }, { label: 'Contour', value: 0.6 }, { label: 'None', value: 1 }] },
];

function FactorChoice({ choice, value, onChange }) {
  const { key, label, presets } = choice;
  return <div className="min-w-0"><p className="label mb-2 flex justify-between gap-2"><span>{key} · {label}</span><span>{value}</span></p><PresetChoice name={label} presets={presets} value={value} onChoose={(chosen) => onChange(key, chosen)} /></div>;
}

export function FactorPanel({ estimate, slopeFactor, cellCount, factors, onFactorChange, onReset }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-5">
      <div><p className="label text-ink-soft">Illustrative erosion estimate</p><p className="mt-2 font-mono text-sm">A = R · K · LS · C · P</p><output className="mt-3 block font-mono text-5xl tabular-nums" aria-live="polite">{estimate.toFixed(2)}</output><p className="label mt-2 text-ink-soft">LS {slopeFactor.toFixed(3)} · {cellCount} field cells</p></div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-5">
        {FACTOR_CHOICES.map((choice) => <FactorChoice key={choice.key} choice={choice} value={factors[choice.key]} onChange={onFactorChange} />)}
      </div>
      <button type="button" onClick={onReset} className="self-start bg-ink px-4 py-2 font-mono text-xs text-page" style={{ clipPath: NOTCH }}>Reset field</button>
    </div>
  );
}
