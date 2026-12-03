import { colours } from "../../lib/pixel.js";
import { MONTHS, holds, shade } from "./timeline.js";

function MonthCell({ name, year, month, timeline, role, hoveredMonth, onHoverMonth }) {
  const count = timeline.spans.filter((spans) => holds(spans, month)).length;
  const lit = role !== null && holds(timeline.spans[role], month);
  const outlined = hoveredMonth === month || month === timeline.nowIndex;
  return (
    <span
      title={`${name} ${year}: ${count} ${count === 1 ? "role" : "roles"}`}
      onMouseEnter={() => onHoverMonth(month)}
      className="h-3 w-3 transition-[background-color,outline-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
      style={{
        background: lit ? colours.accent : shade(count),
        outline: `1px solid ${outlined ? colours.accent : "transparent"}`,
        outlineOffset: 1,
      }}
    />
  );
}

function YearRow({ year, timeline, role, hoveredMonth, onHoverMonth }) {
  return (
    <div className="flex items-center gap-2">
      <span className="label w-10 text-ink-faint">{year}</span>
      <div className="flex gap-px">
        {MONTHS.map((name, monthOfYear) => {
          const month = year * 12 + monthOfYear;
          if (month > timeline.nowIndex) return <span key={name} className="h-3 w-3" />;
          return (
            <MonthCell
              key={name}
              name={name}
              year={year}
              month={month}
              timeline={timeline}
              role={role}
              hoveredMonth={hoveredMonth}
              onHoverMonth={onHoverMonth}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function MonthGrid({ timeline, role, hoveredMonth, onHoverMonth }) {
  return (
    <div data-field-clear="" className="mt-8 w-fit" onMouseLeave={() => onHoverMonth(null)}>
      {timeline.years.map((year) => (
        <YearRow key={year} year={year} timeline={timeline} role={role} hoveredMonth={hoveredMonth} onHoverMonth={onHoverMonth} />
      ))}
      <p className="mt-3 text-sm text-ink-soft">
        One square per month in work.
        <br />
        Darker means more roles at once.
      </p>
    </div>
  );
}
