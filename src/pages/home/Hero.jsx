import { Plan, Reveal } from "../../ui/index.js";
import { person } from "../../data/index.js";
import { useCvWindow } from "../../ui/window/useCvWindow.jsx";

function RoleLines({ role }) {
  return (
    <p className="label flex flex-col gap-1 self-start leading-relaxed text-ink-soft">
      {role.split(/\s+[/·]\s+/).map((line, lineIndex) => (
        <Reveal key={line} delay={0.15 + lineIndex * 0.05}>
          {line}
        </Reveal>
      ))}
    </p>
  );
}

export default function Hero() {
  const { linkProps, cvWindow } = useCvWindow();
  return (
    <>
      <Plan name="Hero" as="header" data-field-hero="" data-grid-zone="hero" className="wrap flex min-h-[90vh] flex-col pt-16 md:pt-24">
        <h1 className="self-start text-5xl leading-[0.95] font-normal tracking-tight text-ink md:text-7xl lg:text-8xl">
          <Reveal className="whitespace-pre-line" delay={0}>
            {person.headline}
          </Reveal>
        </h1>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_560px]">
          <div className="grid gap-6 self-start md:grid-cols-[260px_minmax(0,1fr)] md:gap-10 lg:grid-cols-1 lg:gap-6">
            <RoleLines role={person.role} />
            <div className="self-start">
              <Reveal delay={0.3}>
                <a {...linkProps} className="notch relative inline-flex h-10 items-center justify-center bg-ink px-6 font-mono text-xs text-page hover:bg-ink-soft">
                  CV
                </a>
              </Reveal>
            </div>
          </div>
        </div>
        <p className="pointer-only mt-auto self-start pt-10 font-mono text-sm text-ink-soft">
          <Reveal delay={0.5}>Move the pointer to leave a trail of heat. Press and hold, then let go.</Reveal>
        </p>
      </Plan>
      {cvWindow}
    </>
  );
}
