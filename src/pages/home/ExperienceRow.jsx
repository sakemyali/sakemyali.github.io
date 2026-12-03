import { ROW, ROW_LEAD, EASE } from "./layout.js";

export default function ExperienceRow({ entry, active, dim, onEnter, onLeave }) {
  return (
    <li onMouseEnter={onEnter} onMouseLeave={onLeave} data-field-clear="" className={`${ROW} transition-opacity ${EASE} ${dim ? "opacity-40" : ""}`}>
      <div className={ROW_LEAD}>
        <span className={`label inline-flex items-center gap-2 transition-colors ${EASE} ${active ? "text-ink" : "text-ink-soft"}`}>
          <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 bg-accent transition-opacity ${EASE} ${active ? "opacity-100" : "opacity-0"}`} />
          {entry.period}
        </span>
        <span>
          <span className="block text-ink">{entry.title}</span>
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
