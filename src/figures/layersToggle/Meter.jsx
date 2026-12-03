import { MAX_MS, meterSegments } from "./layers.js";

function toPixels(ms, height) {
  return Math.round((ms / MAX_MS) * height);
}

function placeSegments(on, height) {
  let below = 0;
  return meterSegments(on).map((segment) => {
    const bottom = toPixels(below, height);
    below += segment.ms;
    return { ...segment, bottom, height: toPixels(below, height) - bottom };
  });
}

export function Meter({ on, height, width }) {
  return (
    <div className="relative" style={{ height, width }} aria-hidden="true">
      {placeSegments(on, height).map((segment) => (
        <div
          key={segment.key}
          className={`absolute inset-x-0 origin-bottom transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${segment.accent ? "bg-accent" : "bg-ink"}`}
          style={{ bottom: segment.bottom, height: segment.height, transform: `scaleY(${segment.shown ? 1 : 0})` }}
        />
      ))}
    </div>
  );
}
