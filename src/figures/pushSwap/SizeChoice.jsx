import { SIZES } from './game.js';
import { NOTCH } from './notch.js';

export function SizeChoice({ size, disabled, onChoose }) {
  return (
    <div role="group" aria-label="Number of values" className="flex items-center gap-2">
      <span aria-hidden="true" className="font-mono text-[11px] text-ink-soft">size</span>
      {SIZES.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-pressed={choice === size}
          aria-label={`${choice} values`}
          disabled={disabled}
          onClick={() => onChoose(choice)}
          className="bg-pale px-3 py-1.5 font-mono text-[11px] aria-pressed:bg-ink aria-pressed:text-page focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-40"
          style={{ clipPath: NOTCH }}
        >
          {choice}
        </button>
      ))}
    </div>
  );
}
