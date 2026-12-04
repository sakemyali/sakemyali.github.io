import { KEY_ROWS, OPERATION_KEYS } from './keys.js';
import { describeOperation } from './words.js';
import { NOTCH } from './notch.js';

function OperationButton({ command, disabled, onMove }) {
  const key = OPERATION_KEYS[command];
  return (
    <button
      type="button"
      title={`${describeOperation(command)} (key ${key.toUpperCase()})`}
      aria-label={`${command}: ${describeOperation(command)}`}
      aria-keyshortcuts={key.toUpperCase()}
      disabled={disabled}
      onClick={() => onMove(command)}
      className="flex items-baseline gap-2 bg-pale px-3 py-2 font-mono text-xs hover:bg-ink hover:text-page focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-40"
      style={{ clipPath: NOTCH }}
    >
      {command}
      <span aria-hidden="true" className="text-[10px] uppercase text-ink-soft">{key}</span>
    </button>
  );
}

export function OperationButtons({ disabled, onMove }) {
  return (
    <div role="group" aria-label="Operations" className="flex flex-col gap-2">
      {KEY_ROWS.map((row) => (
        <div key={row.join()} className="flex flex-wrap gap-2">
          {row.map((command) => (
            <OperationButton key={command} command={command} disabled={disabled} onMove={onMove} />
          ))}
        </div>
      ))}
    </div>
  );
}
