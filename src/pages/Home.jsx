import { useEffect, useRef, useState } from "react";
import { Plan, Reveal, Notch, Footer } from "../ui/index.js";
import { Figure } from "../figures/index.jsx";
import { person, education, paper } from "../data/index.js";
import Work from "./home/Work.jsx";
import Experience from "./home/Experience.jsx";
import DrawRule from "./home/DrawRule.jsx";
import Heading from "./home/Heading.jsx";
import { SPLIT, ROW, ROW_LEAD } from "./home/layout.js";
import { plural } from "./home/words.js";

function PushSwapOverlay({ open, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label="push_swap"
      className="m-auto w-[min(1280px,calc(100vw-40px))] max-w-none translate-y-0 bg-page p-6 text-ink opacity-100 transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] backdrop:bg-ink/60 starting:open:translate-y-4 starting:open:opacity-0 md:p-10"
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <span className="font-mono text-sm text-ink-soft">push_swap, replaying the program&rsquo;s own moves</span>
        <Notch size="sm" tone="pale" onClick={onClose}>
          Close
        </Notch>
      </div>
      {open && <Figure slug="push-swap" size="hero" />}
    </dialog>
  );
}

function Rows({ title, note, children }) {
  return (
    <div className={SPLIT}>
      <Heading title={title} note={note} />
      <div>
        <DrawRule strong={false} />
        <ul>{children}</ul>
      </div>
    </div>
  );
}

let homeShown = false;

export default function Home() {
  const [playing, setPlaying] = useState(false);
  const [again] = useState(() => homeShown);
  useEffect(() => {
    homeShown = true;
  }, []);

  return (
    <div className="[&_.label]:text-xs">
      <Plan name="Hero" as="header" data-field-hero="" className="wrap flex min-h-[90vh] flex-col pt-16 md:pt-24">
        <h1 data-field-clear="" className="self-start text-5xl leading-[0.95] font-normal tracking-tight text-ink md:text-7xl lg:text-8xl">
          <Reveal className="whitespace-pre-line" delay={0}>
            {person.headline}
          </Reveal>
        </h1>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_560px]">
          <div className="grid gap-6 self-start md:grid-cols-[260px_minmax(0,1fr)] md:gap-10 lg:grid-cols-1 lg:gap-6">
            <p data-field-clear="" className="label flex flex-col gap-1 self-start leading-relaxed text-ink-soft">
              {person.role.split(/\s+[/·]\s+/).map((line, k) => (
                <Reveal key={line} delay={0.15 + k * 0.05}>
                  {line}
                </Reveal>
              ))}
            </p>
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

      <Plan name="Work" as="section" id="work" carry={again} className="wrap mt-32 scroll-mt-24">
        <Work still={again} />
      </Plan>

      <Plan name="Experience" as="section" id="experience" className="wrap mt-32 scroll-mt-24">
        <Experience />
      </Plan>

      <Plan name="Education" as="section" className="wrap mt-32">
        <Rows title="Education" note={`${plural(education.length, "school", "schools")}.`}>
          {education.map((e) => (
            <li key={e.school} data-field-clear="" className={ROW}>
              <div className={ROW_LEAD}>
                <span className="label text-ink-faint">{e.period}</span>
                <span>
                  <span className="block text-ink">{e.school}</span>
                  <span className="block text-sm text-ink-soft">{e.degree}</span>
                </span>
              </div>
              <span className="text-sm text-ink-soft">{e.desc}</span>
            </li>
          ))}
        </Rows>
      </Plan>

      <Plan name="Writing" as="section" className="wrap mt-32">
        <Rows title="Writing" note="One paper, and notes on the projects.">
          <li data-field-clear="" className={ROW}>
            <div className={ROW_LEAD}>
              <span className="label text-ink-faint">{paper.year}</span>
              <span>
                <span className="block text-ink">{paper.title}</span>
                <span className="block text-sm text-ink-soft">{paper.venue}</span>
              </span>
            </div>
            <span className="text-sm text-ink-soft">{paper.desc}</span>
          </li>
          <li className="pt-6">
            <Notch to="/writing" tone="pale" size="sm">
              Read the writing
            </Notch>
          </li>
        </Rows>
      </Plan>

      <div className="mt-32">
        <Footer>
          <div className="mt-12">
            <Figure slug="stack" size="card" />
          </div>
          <div className="mt-8 flex justify-center">
            <Notch onClick={() => setPlaying(true)}>play push_swap</Notch>
          </div>
        </Footer>
      </div>

      <PushSwapOverlay open={playing} onClose={() => setPlaying(false)} />
    </div>
  );
}
