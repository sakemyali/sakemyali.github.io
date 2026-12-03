import { Plan, Glitch } from "../../ui";
import Meta from "./Meta.jsx";

export default function Header({ project, morph }) {
  return (
    <>
      <Plan name="title" as="header" carry className="mt-12">
        <div data-field-clear className="label text-[12px] text-ink-faint">{project.slug}</div>
        <h1 style={morph.title} data-field-clear className="mt-3 text-[44px] leading-[1.05] tracking-[-0.02em] break-words text-ink md:text-[88px]">
          <Glitch>{project.title}</Glitch>
        </h1>
      </Plan>
      <Plan name="statement" className="mt-6 max-w-[620px]">
        <p data-field-clear className="text-[18px] leading-snug text-ink">{project.statement}</p>
      </Plan>
      <Plan name="meta" className="mt-10">
        <Meta project={project} />
      </Plan>
    </>
  );
}
