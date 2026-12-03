import { Plan, Glitch, GlitchBox, MorphLink, useMorph } from "../../ui";
import { Figure } from "../../figures/index.jsx";
import { twoDigits } from "../shared/format.js";

export default function NextProject({ next, total }) {
  const morph = useMorph(`project-${next.slug}`);
  return (
    <Plan name="next">
      <MorphLink to={`/project/${next.slug}`} morph={`project-${next.slug}`} style={morph.box} className="group grid grid-cols-1 items-center gap-8 border-y-2 border-ink py-8 md:grid-cols-[minmax(0,1fr)_238px]">
        <div data-field-clear>
          <div className="label text-[12px] text-ink-faint">
            Next · {next.no} / {twoDigits(total)}
          </div>
          <div style={morph.title} className="mt-4 text-[32px] leading-tight break-words text-ink md:text-[44px]">
            <Glitch>{next.title}</Glitch> <span aria-hidden="true">→</span>
          </div>
          <div className="label mt-2 text-[12px] text-ink-faint">{next.slug}</div>
        </div>
        <div style={morph.figure} className="min-w-0">
          <GlitchBox className="h-[126px] w-full min-w-0 overflow-hidden">
            <Figure slug={next.slug} size="row" />
          </GlitchBox>
        </div>
      </MorphLink>
    </Plan>
  );
}
