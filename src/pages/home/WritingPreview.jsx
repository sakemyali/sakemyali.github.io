import { Notch } from "../../ui/index.js";
import { paper } from "../../data/index.js";
import Rows from "./Rows.jsx";
import EntryRow from "./EntryRow.jsx";

function ReadLink() {
  return (
    <li className="pt-6">
      <Notch to="/writing" tone="pale" size="sm">
        All writing
      </Notch>
    </li>
  );
}

export default function WritingPreview() {
  return (
    <Rows title="Writing">
      <EntryRow when={paper.year} title={paper.title} subtitle={paper.venue} desc={paper.desc} />
      <ReadLink />
    </Rows>
  );
}
