import { useState } from "react";
import { LAYERS, latencyWith, newestLayer } from "./layersToggle/layers.js";
import { Meter } from "./layersToggle/Meter.jsx";
import { Stack } from "./layersToggle/Stack.jsx";
import { Caption } from "./layersToggle/Caption.jsx";

const SIZES = {
  hero: { bar: 30, gap: 6, meter: 40 },
  card: { bar: 14, gap: 5, meter: 22 },
  row: { bar: 9, gap: 4, meter: 16 },
};

export default function LayersToggle({ size = "hero" }) {
  const spec = SIZES[size] ?? SIZES.hero;
  const hero = size === "hero";
  const [level, setLevel] = useState(hero ? 3 : 5);
  const [hover, setHover] = useState(null);
  const on = hover ?? level;
  const stackHeight = LAYERS.length * spec.bar + (LAYERS.length - 1) * spec.gap;
  const total = latencyWith(on);

  const toggle = (index) => setLevel(index + 1 === level ? index : index + 1);

  const stack = <Stack hero={hero} on={on} level={level} spec={spec} onHover={setHover} onToggle={toggle} />;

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
      <Caption newest={newestLayer(on)} />
    </figure>
  );
}
