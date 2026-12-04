import { Notch } from "../../ui/index.js";
import { paper, posts } from "../../data/index.js";
import Rows from "./Rows.jsx";
import EntryRow from "./EntryRow.jsx";

function ReadLink() {
  return (
    <li className="pt-6">
      <Notch to="/writing" tone="pale" size="sm">
        Read the writing
      </Notch>
    </li>
  );
}

export default function WritingPreview() {
  const published = posts.length > 0;
  return (
    <Rows title="Writing" note={published ? "One paper, and notes on the projects." : "One paper."}>
      <EntryRow when={paper.year} title={paper.title} subtitle={paper.venue} desc={paper.desc} />
      <ReadLink />
    </Rows>
  );
}
