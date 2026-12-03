import { LAYERS } from "./layers.js";

function layerTone(index, on) {
  if (index === on - 1) return "bg-accent";
  if (index < on) return "bg-ink";
  return "border border-ink-faint bg-page";
}

function HeroLayer({ layer, index, on, level, spec, onHover, onToggle }) {
  return (
    <div className="flex min-w-0 items-center gap-2 sm:gap-4" onPointerEnter={() => onHover(index + 1)}>
      <span className="label w-[40%] max-w-[360px] shrink-0 truncate text-ink-soft">
        <span className="text-ink">{layer.name}</span> · {layer.adds}
      </span>
      <button
        type="button"
        aria-pressed={index < level}
        aria-label={`${layer.name}, ${layer.adds}, adds ${layer.ms.toFixed(3)} ms`}
        onClick={() => onToggle(index)}
        className={`block flex-1 cursor-pointer outline-offset-2 focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink ${layerTone(index, on)}`}
        style={{ height: spec.bar }}
      />
      <span className="label shrink-0 text-right text-ink-soft">+{layer.ms.toFixed(3)}</span>
    </div>
  );
}

function SmallLayer({ index, on, spec, onHover }) {
  return <div className={`shrink-0 ${layerTone(index, on)}`} style={{ height: spec.bar }} onPointerEnter={() => onHover(index + 1)} />;
}

export function Stack({ hero, on, level, spec, onHover, onToggle }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col-reverse" style={{ gap: spec.gap }} onPointerLeave={() => onHover(null)}>
      {LAYERS.map((layer, index) =>
        hero ? (
          <HeroLayer key={layer.name} layer={layer} index={index} on={on} level={level} spec={spec} onHover={onHover} onToggle={onToggle} />
        ) : (
          <SmallLayer key={layer.name} index={index} on={on} spec={spec} onHover={onHover} />
        ),
      )}
    </div>
  );
}
