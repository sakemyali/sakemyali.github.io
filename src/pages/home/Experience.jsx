import { experience } from "../../data/index.js";
import DrawRule from "./DrawRule.jsx";
import Heading from "./Heading.jsx";
import ExperienceRow from "./ExperienceRow.jsx";
import useRowFocus from "./useRowFocus.js";
import StrandsFigure from "./StrandsFigure.jsx";
import { SPLIT } from "./layout.js";
import { plural } from "./words.js";

export default function Experience() {
  const { focus, handlersFor } = useRowFocus();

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
              {...handlersFor(index)}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}
