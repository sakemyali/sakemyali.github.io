import { reducedMotion } from "../../lib/pixel.js";
import { twoDigits } from "../shared/format.js";

function jumpToSection(event, id) {
  event.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  history.replaceState(history.state, "", `#${id}`);
}

function ContentsItem({ section, index, current }) {
  return (
    <li>
      <a
        href={`#${section.id}`}
        onClick={(event) => jumpToSection(event, section.id)}
        aria-current={current ? "location" : undefined}
        className={`flex items-center gap-3 text-[13px] ${current ? "text-ink" : "text-ink-soft hover:text-ink"}`}
      >
        <span className={`inline-block size-[7px] ${current ? "bg-accent" : "bg-line"}`} aria-hidden="true" />
        <span className="w-6 font-mono text-[12px]">{twoDigits(index + 1)}</span>
        <span>{section.title}</span>
      </a>
    </li>
  );
}

export default function Contents({ sections, active }) {
  return (
    <nav aria-label="On this page" className="lg:sticky lg:top-24">
      <div data-field-clear className="label mb-4 text-[12px] text-ink-faint">Contents</div>
      <ol data-field-clear className="space-y-2">
        {sections.map((section, index) => (
          <ContentsItem key={section.id} section={section} index={index} current={section.id === active} />
        ))}
      </ol>
    </nav>
  );
}
