import { Plan } from "../../ui";
import { twoDigits } from "../shared/format.js";
import Block from "./Blocks";

function SectionTitle({ section, index }) {
  return (
    <Plan name={`${section.id}/title`}>
      <h2 data-field-clear className="flex items-baseline gap-3 text-[26px] text-ink">
        <span className="inline-flex items-center gap-2 self-center font-mono text-[12px] text-ink-soft">
          <span className="inline-block size-[6px] shrink-0 bg-accent" aria-hidden="true" />
          {twoDigits(index + 1)}
        </span>
        <span className="sr-only">. </span>
        {section.title}
      </h2>
    </Plan>
  );
}

export default function Section({ section, index, source }) {
  return (
    <section id={section.id} className="scroll-mt-24">
      <SectionTitle section={section} index={index} />
      <div className="mt-6 space-y-6">
        {section.blocks.map((block, blockIndex) => (
          <Plan key={blockIndex} name={`${section.id}/${block.type}`}>
            <Block block={block} source={source} />
          </Plan>
        ))}
      </div>
    </section>
  );
}
