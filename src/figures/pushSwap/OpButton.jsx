import { OPERATION_KEYS } from './keys.js';
import { describeOperation, shortName } from './words.js';
import { NOTCH } from './notch.js';

const GLYPHS = { sa: '↕', sb: '↕', ss: '↕↕', pa: '←', pb: '→', ra: '↓', rb: '↓', rr: '↓↓', rra: '↑', rrb: '↑', rrr: '↑↑' };
const SIZES = { main: 'h-10 px-3 text-[13px]', compact: 'h-7 px-2 text-[11px]' };

function previewEvents(command, onPreview) {
  const hide = () => onPreview(null);
  const focused = (event) => event.currentTarget.matches(':focus-visible') && onPreview(command);
  return { onPointerEnter: () => onPreview(command), onPointerLeave: hide, onFocus: focused, onBlur: hide };
}

export function OpButton({ command, main, disabled, onMove, onPreview }) {
  const key = OPERATION_KEYS[command];
  return (
    <button
      type="button"
      aria-label={`${command}: ${describeOperation(command)}`}
      aria-keyshortcuts={key.toUpperCase()}
      disabled={disabled}
      onClick={() => onMove(command)}
      {...previewEvents(command, onPreview)}
      className={`group inline-flex min-w-0 items-center gap-1.5 bg-pale font-mono whitespace-nowrap text-ink transition-colors hover:bg-ink hover:text-page focus-visible:bg-ink focus-visible:text-page focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 ${SIZES[main ? 'main' : 'compact']}`}
      style={{ clipPath: NOTCH }}
    >
      <span aria-hidden="true" className="font-medium">{command}</span>
      <span aria-hidden="true" className="opacity-70">{GLYPHS[command]}</span>
      {main === 'labelled' && <span aria-hidden="true" className="hidden text-[11px] opacity-70 xl:inline">{shortName(command)}</span>}
      <kbd aria-hidden="true" className="font-mono text-[10px] uppercase opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-60 pointer-coarse:hidden">{key}</kbd>
    </button>
  );
}
