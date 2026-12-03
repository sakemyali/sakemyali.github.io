import { useMemo, useState } from "react";
import { colours } from "../../lib/pixel.js";
import { experience } from "../../data/index.js";
import DrawRule from "./DrawRule.jsx";
import Heading from "./Heading.jsx";
import { SPLIT, ROW, ROW_LEAD, EASE } from "./layout.js";
import { plural } from "./words.js";

const FIRST_YEAR = 2026;
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function spansOf(role, nowIndex) {
  return (role.months || []).map(({ year, from, to }) => {
    const start = year * 12 + from - 1;
    if (to == null) return [start, nowIndex];
    return [start, to < from ? (year + 1) * 12 + to - 1 : year * 12 + to - 1];
  });
}

const holds = (spans, m) => spans.some(([a, b]) => m >= a && m <= b);

export default function Experience() {
  const [role, setRole] = useState(null);
  const [month, setMonth] = useState(null);

  const { years, nowIndex, spans } = useMemo(() => {
    const now = new Date();
    const idx = now.getFullYear() * 12 + now.getMonth();
    const list = [];
    for (let y = FIRST_YEAR; y <= now.getFullYear(); y++) list.push(y);
    return { years: list, nowIndex: idx, spans: experience.map((e) => spansOf(e, idx)) };
  }, []);

  const shade = (count) => [colours.faint, colours.mid, colours.dark, colours.ink][Math.min(count, 3)];

  return (
    <div className={SPLIT}>
      <div>
        <Heading title="Experience" note={`${plural(experience.length, "role", "roles")}, newest first.`} />
        <div data-field-clear="" className="mt-8 w-fit" onMouseLeave={() => setMonth(null)}>
          {years.map((y) => (
            <div key={y} className="flex items-center gap-2">
              <span className="label w-10 text-ink-faint">{y}</span>
              <div className="flex gap-px">
                {MONTHS.map((name, mi) => {
                  const m = y * 12 + mi;
                  if (m > nowIndex) return <span key={name} className="h-3 w-3" />;
                  const count = spans.filter((s) => holds(s, m)).length;
                  const lit = role !== null && holds(spans[role], m);
                  return (
                    <span
                      key={name}
                      title={`${name} ${y}: ${count} ${count === 1 ? "role" : "roles"}`}
                      onMouseEnter={() => setMonth(m)}
                      className="h-3 w-3 transition-[background-color,outline-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{
                        background: lit ? colours.accent : shade(count),
                        outline: `1px solid ${month === m || m === nowIndex ? colours.accent : "transparent"}`,
                        outlineOffset: 1,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
          <p className="mt-3 text-sm text-ink-soft">
            One square per month in work.
            <br />
            Darker means more roles at once.
          </p>
        </div>
      </div>
      <div>
        <DrawRule strong={false} />
        <ul>
          {experience.map((e, i) => {
            const active = role === i || (month !== null && holds(spans[i], month));
            const dim = (role !== null || month !== null) && !active;
            return (
              <li
                key={`${e.company}-${e.title}`}
                onMouseEnter={() => setRole(i)}
                onMouseLeave={() => setRole(null)}
                data-field-clear=""
                className={`${ROW} transition-opacity ${EASE} ${dim ? "opacity-40" : ""}`}
              >
                <div className={ROW_LEAD}>
                  <span className={`label inline-flex items-center gap-2 transition-colors ${EASE} ${active ? "text-ink" : "text-ink-soft"}`}>
                    <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 bg-accent transition-opacity ${EASE} ${active ? "opacity-100" : "opacity-0"}`} />
                    {e.period}
                  </span>
                  <span>
                    <span className="block text-ink">{e.title}</span>
                    <span className="block text-sm text-ink-soft">{e.company}</span>
                  </span>
                </div>
                <span className="text-sm text-ink-soft">
                  {e.lines.map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
