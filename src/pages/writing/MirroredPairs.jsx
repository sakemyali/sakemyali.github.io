import { useMemo, useState } from "react";
import { seeded, gaussian } from "../../lib/pixel.js";

function drawSamples(count) {
  const random = seeded(40);
  return Array.from({ length: count }, () => gaussian(random));
}

function MirroredBar({ index, slotWidth, upHeight, downHeight, isOn, onHover }) {
  const x = index * slotWidth + slotWidth * 0.15;
  const barWidth = slotWidth * 0.7;
  return (
    <g onPointerEnter={() => onHover(index)}>
      <rect x={index * slotWidth} y="0" width={slotWidth} height="100" fill="transparent" />
      <rect x={x} y={50 - upHeight} width={barWidth} height={upHeight} fill={isOn ? "var(--accent)" : "var(--ink)"} />
      <rect x={x} y="50.6" width={barWidth} height={downHeight} fill={isOn ? "var(--accent)" : "#B9B9B2"} opacity={isOn ? 0.45 : 1} />
    </g>
  );
}

export default function MirroredPairs({ count = 28, lit = 7, height = 200, caption, className = "" }) {
  const [hover, setHover] = useState(null);
  const draws = useMemo(() => drawSamples(count), [count]);
  const up = draws.map((draw) => Math.exp(0.45 * draw));
  const down = draws.map((draw) => Math.exp(-0.45 * draw));
  const top = Math.max(...up, ...down);
  const on = hover ?? lit;
  const slotWidth = 100 / count;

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
        {draws.map((_, index) => (
          <MirroredBar
            key={index}
            index={index}
            slotWidth={slotWidth}
            upHeight={(up[index] / top) * 48}
            downHeight={(down[index] / top) * 48}
            isOn={index === on}
            onHover={setHover}
          />
        ))}
        <rect x="0" y="49.8" width="100" height="0.4" fill="var(--ink)" />
      </svg>
      {caption && <figcaption data-field-clear className="mt-3 font-mono text-[12px] leading-relaxed text-ink-soft">{caption}</figcaption>}
    </figure>
  );
}
