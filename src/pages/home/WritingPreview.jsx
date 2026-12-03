import { Notch } from "../../ui/index.js";
import { paper } from "../../data/index.js";
import Rows from "./Rows.jsx";
import EntryRow from "./EntryRow.jsx";

export default function WritingPreview() {
  return (
    <Rows title="Writing" note="One paper, and notes on the projects.">
      <EntryRow when={paper.year} title={paper.title} subtitle={paper.venue} desc={paper.desc} />
      <li className="pt-6">
        <Notch to="/writing" tone="pale" size="sm">
          Read the writing
        </Notch>
      </li>
    </Rows>
  );
}
