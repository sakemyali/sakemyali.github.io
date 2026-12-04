import { useMemo, useState } from "react";
import { experience } from "../../data/index.js";
import DrawRule from "./DrawRule.jsx";
import Heading from "./Heading.jsx";
import MonthGrid from "./MonthGrid.jsx";
import ExperienceRow from "./ExperienceRow.jsx";
import { SPLIT } from "./layout.js";
import { buildTimeline, holds } from "./timeline.js";
import { plural } from "./words.js";

export default function Experience() {
  const [role, setRole] = useState(null);
  const [month, setMonth] = useState(null);
  const timeline = useMemo(() => buildTimeline(experience), []);
  const anyHover = role !== null || month !== null;

  return (
    <div className={SPLIT}>
      <div>
        <Heading title="Experience" note={`${plural(experience.length, "role", "roles")}, newest first.`} />
        <MonthGrid timeline={timeline} role={role} hoveredMonth={month} onHoverMonth={setMonth} />
      </div>
      <div>
        <DrawRule strong={false} />
        <ul>
          {experience.map((entry, index) => {
            const active = role === index || (month !== null && holds(timeline.spans[index], month));
            return (
              <ExperienceRow
                key={`${entry.company}-${entry.title}`}
                entry={entry}
                active={active}
                dim={anyHover && !active}
                onEnter={() => setRole(index)}
                onLeave={() => setRole(null)}
              />
            );
          })}
        </ul>
      </div>
    </div>
  );
}
