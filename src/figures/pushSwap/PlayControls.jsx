import { NOTCH } from './notch.js';

export function PlayControls({ size, game, isSorted, planLength, onSolve, onStop, onShuffle }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${size === 'hero' ? 'mt-5' : 'mt-2'}`}>
      <button type="button" onClick={game.playing ? onStop : onSolve} className="bg-ink px-3 py-1.5 font-mono text-[11px] text-page" style={{ clipPath: NOTCH }}>{game.playing ? 'Stop' : 'Solve'}</button>
      <button type="button" onClick={onShuffle} className="bg-pale px-3 py-1.5 font-mono text-[11px]" style={{ clipPath: NOTCH }}>Shuffle</button>
      <output className="font-mono text-[11px] tabular-nums" aria-live="polite">{game.count} moves{game.last ? ` · ${game.last}` : ''}{isSorted ? ' · Sorted' : ''}{size === 'card' ? ` / program ${planLength}` : ''}</output>
    </div>
  );
}
