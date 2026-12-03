import { RUN_NOTCH } from './styles.js';

export function CommandPreview({ line }) {
  return <div className="mb-3 truncate font-mono text-[11px]">$ {line}</div>;
}

export function CommandForm({ line, onChange, onRun }) {
  const handleSubmit = (event) => {
    event.preventDefault();
    onRun();
  };
  return (
    <form className="flex items-center gap-3 border-b border-ink pb-3" onSubmit={handleSubmit}>
      <span className="font-mono" aria-hidden="true">$</span>
      <input aria-label="Shell command line" className="min-w-0 flex-1 bg-transparent font-mono text-sm outline-offset-4" value={line} onChange={(event) => onChange(event.target.value)} maxLength={512} autoComplete="off" autoCapitalize="off" spellCheck={false} />
      <button type="submit" className="bg-ink px-3 py-1.5 font-mono text-xs text-page" style={{ clipPath: RUN_NOTCH }}>Run</button>
    </form>
  );
}
