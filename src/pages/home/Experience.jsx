import { useState } from "react";
import { experience } from "../../data/index.js";
import DrawRule from "./DrawRule.jsx";
import Heading from "./Heading.jsx";
import ExperienceRow from "./ExperienceRow.jsx";
import StrandsFigure from "./StrandsFigure.jsx";
import { SPLIT } from "./layout.js";
import { plural } from "./words.js";

export default function Experience() {
  const [focus, setFocus] = useState(null);

  return (
    <div className={SPLIT}>
      <Heading title="Experience" note={`${plural(experience.length, "role", "roles")}, newest first.`} />
      <div>
        <StrandsFigure focus={focus} />
        <DrawRule strong={false} />
        <ul>
          {experience.map((entry, index) => (
            <ExperienceRow
              key={`${entry.company}-${entry.title}`}
              entry={entry}
              active={focus === index}
              dim={focus !== null && focus !== index}
              onFocus={() => setFocus(index)}
              onClear={() => setFocus(null)}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}
