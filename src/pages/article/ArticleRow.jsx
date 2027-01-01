import { Plan } from "../../ui";
import Block from "../project/Blocks";
import { ARTICLE_GRID } from "./layout.js";
import LeadColumn from "./LeadColumn.jsx";
import Note from "./Note.jsx";

export default function ArticleRow({ row, index, litIndex, onLight, leadFigure, figure }) {
  const hasNotes = row.notes.length > 0;
  const lit = hasNotes && litIndex === index;
  return (
    <div
      className={ARTICLE_GRID}
      onMouseEnter={hasNotes ? () => onLight(index) : undefined}
      onMouseLeave={hasNotes ? () => onLight(null) : undefined}
    >
      <LeadColumn shown={leadFigure} figure={figure} />
      <Plan name={`body/${row.block.type}`} className="min-w-0">
        <Block block={row.block} />
      </Plan>
      <div className="space-y-6">
        {row.notes.map((note) => (
          <Plan key={note.key} name={`note/${note.key}`}>
            <Note note={note} lit={lit} />
          </Plan>
        ))}
      </div>
    </div>
  );
}
