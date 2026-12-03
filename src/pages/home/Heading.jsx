import { SectionHeading } from "../../ui/index.js";

export default function Heading({ title, note }) {
  return (
    <div data-field-clear="" className="self-start">
      <SectionHeading title={title} />
      {note && <p className="mt-3 text-sm text-ink-soft">{note}</p>}
    </div>
  );
}
