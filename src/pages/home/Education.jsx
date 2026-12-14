import { education } from "../../data/index.js";
import Rows from "./Rows.jsx";
import EntryRow from "./EntryRow.jsx";

export default function Education() {
  return (
    <Rows title="Education">
      {education.map((entry) => (
        <EntryRow key={entry.school} when={entry.period} title={entry.school} subtitle={entry.degree} desc={entry.desc} />
      ))}
    </Rows>
  );
}
