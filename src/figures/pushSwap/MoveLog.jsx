const SHOWN = 14;

function Chip({ command, latest, solver }) {
  const tone = solver ? 'border-ink' : 'border-line';
  return <li className={`border ${tone} px-1.5 py-0.5 font-mono text-[11px] ${latest ? 'bg-ink text-page' : 'text-ink'}`}>{command}</li>;
}

export function MoveLog({ moves, solver }) {
  const hidden = Math.max(0, moves.length - SHOWN);
  return (
    <div className="flex min-h-8 min-w-0 flex-1 items-center gap-3">
      <span className="label shrink-0 text-ink-soft">{solver ? 'Solver' : 'Log'}</span>
      {!moves.length && <span className="font-mono text-[11px] text-ink-soft">no moves yet</span>}
      <ol aria-label={solver ? "Solver's moves" : 'Your moves'} className="flex min-w-0 flex-wrap items-center gap-1">
        {hidden > 0 && <li className="font-mono text-[11px] text-ink-soft">+{hidden}</li>}
        {moves.slice(-SHOWN).map((command, index, shown) => (
          <Chip key={hidden + index} command={command} solver={solver} latest={index === shown.length - 1} />
        ))}
      </ol>
    </div>
  );
}
