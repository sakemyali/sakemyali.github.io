import { NOTCH } from './notch.js';

const TONES = {
  ink: 'bg-ink text-page hover:bg-ink-soft',
  pale: 'bg-pale text-ink hover:bg-line',
};

export function Button({ ref, name, shortcut, tone = 'pale', pressed, disabled, onClick, children }) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={name}
      aria-keyshortcuts={shortcut}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`${TONES[tone]} group inline-flex h-8 items-center gap-2 px-3 font-mono text-[11px] transition-colors aria-pressed:bg-ink aria-pressed:text-page disabled:pointer-events-none disabled:opacity-40`}
      style={{ clipPath: NOTCH }}
    >
      {children || name}
      {shortcut && <kbd aria-hidden="true" className="font-mono text-[10px] uppercase opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-60 pointer-coarse:hidden">{shortcut.split(' ')[0]}</kbd>}
    </button>
  );
}
