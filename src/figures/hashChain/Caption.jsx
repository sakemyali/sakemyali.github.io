import { Notch } from "../../ui/index.js";

export function Caption({ result, onVerify, onReset }) {
  return (
    <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-3">
      <span className="font-mono text-xs leading-relaxed text-ink-soft">Fig. 03. Each entry's SHA-256 covers its fields and the hash before it. Click an entry to edit its record.</span>
      <span className="flex flex-wrap items-center gap-3">
        <span className="label text-ink" aria-live="polite">{result}</span>
        <Notch size="sm" tone="ink" onClick={onVerify}>
          Verify
        </Notch>
        <Notch size="sm" tone="pale" onClick={onReset}>
          Reset
        </Notch>
      </span>
    </figcaption>
  );
}
