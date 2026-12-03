import { ENTRIES, SHOWN } from "./entries.js";
import { recordsFor } from "./chain.js";

function hashPrefix(chain, index, field) {
  return chain ? chain[index][field].slice(0, 32) : "…";
}

function fieldText(value) {
  return value === null ? "null" : value;
}

export function Inspector({ index, flags, status, sealed, live }) {
  const shown = recordsFor(flags)[index];
  return (
    <div className="mt-6 grid gap-x-8 gap-y-1 border-t border-line pt-4 font-mono text-[12px] sm:grid-cols-[160px_1fr]">
      <span className="label text-ink-faint">Entry {index + 1}</span>
      <span className="label text-ink-faint">audit_log</span>
      {SHOWN.map((key) => (
        <div key={key} className="contents">
          <span className="text-ink-soft">{key}</span>
          <span className={`break-all ${flags[index] && ENTRIES[index].edit.field === key ? "text-accent" : "text-ink"}`}>
            {fieldText(shown[key])}
          </span>
        </div>
      ))}
      <span className="text-ink-soft">prev_hash</span>
      <span className="break-all text-ink">{hashPrefix(live, index, "prev")}</span>
      <span className="text-ink-soft">entry_hash</span>
      <span className="break-all text-ink">{hashPrefix(sealed, index, "hash")}</span>
      <span className="text-ink-soft">recomputed</span>
      <span className={`break-all ${status[index] === "ok" ? "text-ink" : "text-accent"}`}>{hashPrefix(live, index, "hash")}</span>
    </div>
  );
}
