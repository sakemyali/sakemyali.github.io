import { education } from "../../data/index.js";
import Rows from "./Rows.jsx";
import EntryRow from "./EntryRow.jsx";
import { plural } from "./words.js";

export default function Education() {
  return (
    <Rows title="Education" note={`${plural(education.length, "school", "schools")}.`}>
      {education.map((entry) => (
        <EntryRow key={entry.school} when={entry.period} title={entry.school} subtitle={entry.degree} desc={entry.desc} />
      ))}
    </Rows>
  );
}
