import { ROW, ROW_LEAD, EASE } from "./layout.js";

export default function ExperienceRow({ entry, active, dim, onEnter, onLeave, onFocus, onBlur }) {
  return (
    <li tabIndex={0} onMouseEnter={onEnter} onMouseLeave={onLeave} onFocus={onFocus} onBlur={onBlur} className={ROW}>
      <div className={ROW_LEAD}>
        <span className={`label inline-flex items-center gap-2 transition-colors ${EASE} ${active ? "text-ink" : "text-ink-soft"}`}>
          <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 bg-accent transition-opacity ${EASE} ${active ? "opacity-100" : "opacity-0"}`} />
          {entry.period}
        </span>
        <span>
          <span className={`block transition-colors ${EASE} ${dim ? "text-ink-soft" : "text-ink"}`}>{entry.title}</span>
          <span className="block text-sm text-ink-soft">{entry.company}</span>
        </span>
      </div>
      <span className="text-sm text-ink-soft">
        {entry.lines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </span>
    </li>
  );
}
