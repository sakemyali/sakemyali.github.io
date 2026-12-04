import { CONTROL_KEYS } from './keys.js';
import { NOTCH } from './notch.js';

function ControlButton({ label, name, shortcut, dark, disabled, onClick }) {
  const tone = dark ? 'bg-ink text-page' : 'bg-pale';
  return (
    <button
      type="button"
      aria-label={name}
      aria-keyshortcuts={shortcut}
      disabled={disabled}
      onClick={onClick}
      className={`${tone} px-3 py-1.5 font-mono text-[11px] focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-40`}
      style={{ clipPath: NOTCH }}
    >
      {label}
    </button>
  );
}

function showMeLabel(playing) {
  if (playing) return 'Stop';
  return 'Show me';
}

export function PlayControls({ game, canUndo, onShowMe, onUndo, onShuffle }) {
  const label = showMeLabel(game.playing);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ControlButton label={label} name={label} shortcut={CONTROL_KEYS.showMe.toUpperCase()} dark onClick={onShowMe} />
      <ControlButton label="Undo" name="Undo" shortcut={`${CONTROL_KEYS.undo.toUpperCase()} Backspace Control+Z Meta+Z`} disabled={!canUndo} onClick={onUndo} />
      <ControlButton label="New shuffle" name="New shuffle" shortcut={CONTROL_KEYS.shuffle.toUpperCase()} disabled={game.playing} onClick={onShuffle} />
    </div>
  );
}
