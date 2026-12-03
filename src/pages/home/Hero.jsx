import { Plan, Reveal } from "../../ui/index.js";
import { person } from "../../data/index.js";

function RoleLines({ role }) {
  return (
    <p data-field-clear="" className="label flex flex-col gap-1 self-start leading-relaxed text-ink-soft">
      {role.split(/\s+[/·]\s+/).map((line, lineIndex) => (
        <Reveal key={line} delay={0.15 + lineIndex * 0.05}>
          {line}
        </Reveal>
      ))}
    </p>
  );
}

export default function Hero() {
  return (
    <Plan name="Hero" as="header" data-field-hero="" className="wrap flex min-h-[90vh] flex-col pt-16 md:pt-24">
      <h1 data-field-clear="" className="self-start text-5xl leading-[0.95] font-normal tracking-tight text-ink md:text-7xl lg:text-8xl">
        <Reveal className="whitespace-pre-line" delay={0}>
          {person.headline}
        </Reveal>
      </h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_560px]">
        <div className="grid gap-6 self-start md:grid-cols-[260px_minmax(0,1fr)] md:gap-10 lg:grid-cols-1 lg:gap-6">
          <RoleLines role={person.role} />
          <p data-field-clear="" className="max-w-xl self-start text-lg text-ink">
            <Reveal delay={0.3}>{person.statement}</Reveal>
          </p>
        </div>
        <div data-grid-figure="hero" aria-hidden="true" className="h-[196px] w-full lg:h-[252px] xl:h-[336px]" />
      </div>
      <p data-field-clear="" className="pointer-only mt-auto self-start pt-10 font-mono text-sm text-ink-soft">
        <Reveal delay={0.5}>Move the pointer to leave a trail of heat. Press and hold, then let go.</Reveal>
      </p>
    </Plan>
  );
}
