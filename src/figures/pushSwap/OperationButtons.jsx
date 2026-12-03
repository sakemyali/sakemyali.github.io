import { DESCRIPTIONS, OPERATIONS } from './stacks.js';
import { NOTCH } from './notch.js';

export function OperationButtons({ disabled, onMove }) {
  return (
    <div className="flex flex-wrap gap-2">
      {OPERATIONS.map((command, index) => (
        <button
          type="button"
          key={command}
          title={DESCRIPTIONS[index]}
          aria-label={`${command}: ${DESCRIPTIONS[index]}`}
          disabled={disabled}
          onClick={() => onMove(command)}
          className="bg-pale font-mono hover:bg-ink hover:text-page focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-40 px-3 py-2 text-xs"
          style={{ clipPath: NOTCH }}
        >
          {command}
        </button>
      ))}
    </div>
  );
}
