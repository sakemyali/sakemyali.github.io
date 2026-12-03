import { BASE_MS } from "./layers.js";

function NewestLabel({ newest }) {
  if (!newest) return "All layers off";
  return (
    <>
      Newest <span className="text-ink">{newest.name}</span> +{newest.ms.toFixed(3)} ms
    </>
  );
}

export function Caption({ newest }) {
  return (
    <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-3">
      <span className="font-mono text-xs leading-relaxed text-ink-soft">
        Fig. 02. Layers stack up from L0, the bare server at {BASE_MS.toFixed(2)} ms. Each bar adds the mean write latency measured for that layer (T1, 44 paired blocks).
      </span>
      <span className="label flex items-center gap-2 text-ink-soft" aria-live="polite">
        <span className="inline-block h-[8px] w-[8px] bg-accent" aria-hidden="true" />
        <NewestLabel newest={newest} />
      </span>
    </figcaption>
  );
}
