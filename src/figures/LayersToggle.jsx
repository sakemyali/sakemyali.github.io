import { useState } from "react";

const BASE_MS = 2.844;

const LAYERS = [
  { name: "L1", adds: "TLS 1.3 in nginx", ms: 0.011 },
  { name: "L2", adds: "pg_tde: tde_heap tables, WAL encryption", ms: 0.029 },
  { name: "L3-GBDT", adds: "inline LightGBM score on POST /orders", ms: 0.725 },
  { name: "L4", adds: "hashed order_submitted audit entry", ms: 0.328 },
  { name: "L4.7", adds: "security header middlewares", ms: 0.068 },
  { name: "L4.8", adds: "CSRF middleware", ms: 0.225 },
  { name: "L4.9", adds: "JWT verify, no revocation lookup", ms: 0.042 },
  { name: "L5", adds: "JTI revocation lookup (full system)", ms: 0.186 },
];

const MAX_MS = BASE_MS + LAYERS.reduce((sum, layer) => sum + layer.ms, 0);

const SIZES = {
  hero: { bar: 30, gap: 6, meter: 40 },
  card: { bar: 14, gap: 5, meter: 22 },
  row: { bar: 9, gap: 4, meter: 16 },
};

function Meter({ on, height, width }) {
  const px = (ms) => Math.round((ms / MAX_MS) * height);
  const segments = [{ key: "L0", ms: BASE_MS, shown: true, accent: false }];
  LAYERS.forEach((layer, i) => segments.push({ key: layer.name, ms: layer.ms, shown: i < on, accent: i === on - 1 }));
  let below = 0;
  return (
    <div className="relative" style={{ height, width }} aria-hidden="true">
      {segments.map((s) => {
        const bottom = px(below);
        below += s.ms;
        return (
          <div
            key={s.key}
            className={`absolute inset-x-0 origin-bottom transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${s.accent ? "bg-accent" : "bg-ink"}`}
            style={{ bottom, height: px(below) - bottom, transform: `scaleY(${s.shown ? 1 : 0})` }}
          />
        );
      })}
    </div>
  );
}

export default function LayersToggle({ size = "hero" }) {
  const spec = SIZES[size] ?? SIZES.hero;
  const hero = size === "hero";
  const [level, setLevel] = useState(hero ? 3 : 5);
  const [hover, setHover] = useState(null);
  const on = hover ?? level;
  const stackHeight = LAYERS.length * spec.bar + (LAYERS.length - 1) * spec.gap;
  const total = BASE_MS + LAYERS.slice(0, on).reduce((sum, layer) => sum + layer.ms, 0);
  const newest = on > 0 ? LAYERS[on - 1] : null;

  const tone = (i) => (i === on - 1 ? "bg-accent" : i < on ? "bg-ink" : "border border-ink-faint bg-page");

  const stack = (
    <div className="flex min-w-0 flex-1 flex-col-reverse" style={{ gap: spec.gap }} onPointerLeave={() => setHover(null)}>
      {LAYERS.map((layer, i) =>
        hero ? (
          <div key={layer.name} className="flex min-w-0 items-center gap-2 sm:gap-4" onPointerEnter={() => setHover(i + 1)}>
            <span className="label w-[40%] max-w-[360px] shrink-0 truncate text-ink-soft">
              <span className="text-ink">{layer.name}</span> · {layer.adds}
            </span>
            <button
              type="button"
              aria-pressed={i < level}
              aria-label={`${layer.name}, ${layer.adds}, adds ${layer.ms.toFixed(3)} ms`}
              onClick={() => setLevel(i + 1 === level ? i : i + 1)}
              className={`block flex-1 cursor-pointer outline-offset-2 focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink ${tone(i)}`}
              style={{ height: spec.bar }}
            />
            <span className="label shrink-0 text-right text-ink-soft">+{layer.ms.toFixed(3)}</span>
          </div>
        ) : (
          <div
            key={layer.name}
            className={`shrink-0 ${tone(i)}`}
            style={{ height: spec.bar }}
            onPointerEnter={() => setHover(i + 1)}
          />
        ),
      )}
    </div>
  );

  if (!hero) {
    return (
      <div
        className="flex w-full items-end gap-[10%]"
        role="img"
        aria-label={`Security layers L1 to L5 stacked; ${on} on, mean write latency ${total.toFixed(2)} ms`}
      >
        {stack}
        <Meter on={on} height={stackHeight} width={spec.meter} />
      </div>
    );
  }

  return (
    <figure className="w-full">
      <div className="flex items-end gap-4 sm:gap-8">
        {stack}
        <div className="flex shrink-0 flex-col items-center gap-2">
          <span className="label text-ink">{total.toFixed(2)} ms</span>
          <Meter on={on} height={stackHeight} width={spec.meter} />
        </div>
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-3">
        <span className="font-mono text-xs leading-relaxed text-ink-soft">
          Fig. 02. Layers stack up from L0, the bare server at {BASE_MS.toFixed(2)} ms. Each bar adds the mean write latency measured for that layer (T1, 44 paired blocks).
        </span>
        <span className="label flex items-center gap-2 text-ink-soft" aria-live="polite">
          <span className="inline-block h-[8px] w-[8px] bg-accent" aria-hidden="true" />
          {newest ? (
            <>
              Newest <span className="text-ink">{newest.name}</span> +{newest.ms.toFixed(3)} ms
            </>
          ) : (
            "All layers off"
          )}
        </span>
      </figcaption>
    </figure>
  );
}
