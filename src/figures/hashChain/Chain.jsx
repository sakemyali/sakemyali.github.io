import { ENTRIES } from "./entries.js";
import { blockClass, blockLabel, isChecking, STATUS_WORDS, transitionDelay, walkMark } from "./blocks.js";

function ChainLink({ index, state }) {
  return (
    <div
      className={`min-w-[6px] flex-1 border-t transition-[border-color] duration-[160ms] ease-out motion-reduce:transition-none ${state === "ok" ? "border-ink" : "border-dashed border-accent"}`}
      style={transitionDelay(index)}
      aria-hidden="true"
    />
  );
}

function HeroBlock({ entry, index, edited, state, live, walk, spec, onToggle, onInspect }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2" style={{ flex: `0 1 ${spec.max}px` }} onPointerEnter={() => onInspect(index)}>
      <button
        type="button"
        aria-pressed={edited}
        aria-label={`Entry ${index + 1}, ${entry.action}: ${STATUS_WORDS[state]}. Click to ${edited ? "undo the edit" : "edit its record"}`}
        onClick={() => onToggle(index)}
        className={`${blockClass(state, isChecking(walk, index), spec.text)} cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-ink`}
        style={transitionDelay(index)}
      >
        {blockLabel(state, live, index)}
      </button>
      <span className={`label max-w-full truncate ${state === "ok" ? "text-ink-soft" : "text-accent"}`}>
        {state === "edit" ? "edited" : entry.action}
      </span>
      <span className="label h-[14px] text-ink-faint">{walkMark(walk, index)}</span>
    </div>
  );
}

function SmallBlock({ index, state, label, walk, spec, onHover }) {
  return (
    <div className="min-w-0" style={{ flex: `0 1 ${spec.max}px` }} onPointerEnter={() => onHover(index)}>
      <div className={blockClass(state, isChecking(walk, index), spec.text)} style={transitionDelay(index)}>
        {label}
      </div>
    </div>
  );
}

function ChainBlock({ hero, size, entry, index, flags, status, live, walk, spec, onToggle, onInspect, onHover }) {
  if (hero) {
    return (
      <HeroBlock
        entry={entry}
        index={index}
        edited={flags[index]}
        state={status[index]}
        live={live}
        walk={walk}
        spec={spec}
        onToggle={onToggle}
        onInspect={onInspect}
      />
    );
  }
  const label = size === "card" ? blockLabel(status[index], live, index) : "";
  return <SmallBlock index={index} state={status[index]} label={label} walk={walk} spec={spec} onHover={onHover} />;
}

export function Chain(props) {
  return (
    <div className="flex w-full items-center" onPointerLeave={() => props.onHover(null)}>
      {ENTRIES.flatMap((entry, index) => {
        const body = <ChainBlock key={entry.timestamp} {...props} entry={entry} index={index} />;
        if (index === 0) return [body];
        return [<ChainLink key={`link-${index}`} index={index} state={props.status[index]} />, body];
      })}
    </div>
  );
}
