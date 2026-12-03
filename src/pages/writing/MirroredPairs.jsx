import { useMemo, useState } from "react";
import { seeded, gaussian } from "../../lib/pixel.js";

export default function MirroredPairs({ count = 28, lit = 7, height = 200, caption, className = "" }) {
  const [hover, setHover] = useState(null);
  const draws = useMemo(() => {
    const random = seeded(40);
    return Array.from({ length: count }, () => gaussian(random));
  }, [count]);
  const up = draws.map((z) => Math.exp(0.45 * z));
  const down = draws.map((z) => Math.exp(-0.45 * z));
  const top = Math.max(...up, ...down);
  const on = hover ?? lit;
  const w = 100 / count;

  return (
    <figure className={className}>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height }}
        role="img"
        aria-label="Each draw z as a bar above the axis, its mirror −z as a bar below"
        onPointerLeave={() => setHover(null)}
      >
        {draws.map((_, i) => {
          const hu = (up[i] / top) * 48;
          const hd = (down[i] / top) * 48;
          const x = i * w + w * 0.15;
          const bw = w * 0.7;
          const isOn = i === on;
          return (
            <g key={i} onPointerEnter={() => setHover(i)}>
              <rect x={i * w} y="0" width={w} height="100" fill="transparent" />
              <rect x={x} y={50 - hu} width={bw} height={hu} fill={isOn ? "var(--accent)" : "var(--ink)"} />
              <rect x={x} y="50.6" width={bw} height={hd} fill={isOn ? "var(--accent)" : "#B9B9B2"} opacity={isOn ? 0.45 : 1} />
            </g>
          );
        })}
        <rect x="0" y="49.8" width="100" height="0.4" fill="var(--ink)" />
      </svg>
      {caption && <figcaption data-field-clear className="mt-3 font-mono text-[12px] leading-relaxed text-ink-soft">{caption}</figcaption>}
    </figure>
  );
}
