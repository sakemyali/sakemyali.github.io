import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GlitchBox, MorphLink, useMorph } from "../../ui/index.js";
import { Figure } from "../../figures/index.jsx";
import { projects } from "../../data/index.js";
import DrawRule from "./DrawRule.jsx";
import Heading from "./Heading.jsx";
import { EASE } from "./layout.js";
import { inWords } from "./words.js";

const COLS = "md:grid-cols-[minmax(0,1fr)_168px] md:gap-x-8 lg:grid-cols-[40px_200px_minmax(0,1fr)_168px] lg:gap-x-6";

function Row({ p, isOpen, onRest, onLeave, onOpen }) {
  const key = `project-${p.slug}`;
  const page = `/project/${p.slug}`;
  const m = useMorph(key);
  const [back] = useState(m.active);
  const li = useRef(null);
  const name = useRef(null);
  const navigate = useNavigate();

  useLayoutEffect(() => {
    if (!back || window.location.hash) return;
    queueMicrotask(() => li.current?.scrollIntoView({ block: "center" }));
  }, [back]);

  const go = (e) => {
    if (e.target.closest("a, button")) return;
    if (name.current) name.current.click();
    else navigate(page);
  };

  return (
    <li
      ref={li}
      style={m.box}
      onMouseEnter={onRest}
      onMouseLeave={onLeave}
      onFocus={onOpen}
      onClick={go}
      className="cursor-pointer border-b border-line"
    >
      <div className={`grid gap-4 py-6 ${COLS}`}>
        <div className="flex items-baseline gap-4 lg:contents">
          <span data-field-clear="" className={`label inline-flex items-center gap-2 transition-colors ${EASE} ${isOpen ? "text-ink" : "text-ink-soft"}`}>
            <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 bg-accent transition-opacity ${EASE} ${isOpen ? "opacity-100" : "opacity-0"}`} />
            {p.no}
          </span>
          <span data-field-clear="">
            <MorphLink ref={name} to={page} morph={key} style={m.title} className="inline-block text-lg text-ink underline-offset-4 hover:underline">
              {p.name}
            </MorphLink>
            <span className="label mt-1 block text-ink-faint">{p.authorship}</span>
          </span>
        </div>
        <div data-field-clear="" className="flex flex-col gap-3">
          <p className="text-sm text-ink-soft">{p.what}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="flex flex-wrap gap-1">
              {p.langs.map((l) => (
                <span key={l} className="notch notch-sm inline-flex h-6 items-center bg-pale px-2 font-mono text-xs text-ink-soft">
                  {l}
                </span>
              ))}
            </span>
            <span className="font-mono text-sm text-ink">{p.tests === "—" ? "No tests" : `Tests: ${p.tests}`}</span>
            {p.source ? (
              <a href={p.source} target="_blank" rel="noreferrer" className="text-sm text-ink underline-offset-4 hover:underline">
                GitHub ↗
              </a>
            ) : (
              <span className="label text-ink-faint">
                <span className="mr-1 inline-block h-1.5 w-1.5 bg-accent" />
                Private
              </span>
            )}
            <MorphLink
              to={page}
              morph={key}
              aria-label={`Read about ${p.name}`}
              className="text-sm text-ink underline underline-offset-4 hover:decoration-accent hover:decoration-2"
            >
              Read →
            </MorphLink>
          </div>
        </div>
        <div className="w-full max-w-[240px] md:col-start-2 md:row-span-2 md:row-start-1 md:max-w-none lg:col-start-4 lg:row-span-1">
          <GlitchBox className="w-full">
            <div style={m.figure}>
              <Figure slug={p.slug} size="row" />
            </div>
          </GlitchBox>
        </div>
      </div>
      <div
        inert={!isOpen}
        className={`overflow-clip transition-[block-size,opacity] duration-[360ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${isOpen ? "opacity-100" : "opacity-0"}`}
        style={{ interpolateSize: "allow-keywords", blockSize: isOpen ? "auto" : 0 }}
      >
        <ul data-field-clear="" className="mb-8 divide-y divide-line border-y border-line lg:ml-[288px] lg:mr-[192px]">
          {p.proofs.slice(0, 3).map((proof) => (
            <li key={proof.file} className="grid gap-1 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6">
              <span className="font-mono text-xs break-all text-ink-soft">{proof.file}</span>
              <span className="text-sm text-ink">{proof.claim}</span>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

export default function Work({ still = false }) {
  const [open, setOpen] = useState(0);
  const rest = useRef(0);
  const later = (i) => {
    clearTimeout(rest.current);
    rest.current = setTimeout(() => setOpen(i), 120);
  };
  const now = (i) => {
    clearTimeout(rest.current);
    setOpen(i);
  };
  useEffect(() => () => clearTimeout(rest.current), []);

  return (
    <div>
      <Heading title="Work" note={`${inWords(projects.length)} projects, strongest first.`} />
      <div data-field-clear="" className={`label mt-10 hidden pb-3 text-ink-faint lg:grid ${COLS}`}>
        <span>No.</span>
        <span>Project</span>
        <span>What it is</span>
        <span />
      </div>
      <div className="mt-8 lg:mt-0">
        <DrawRule still={still} />
      </div>
      <ul>
        {projects.map((p, i) => (
          <Row
            key={p.slug}
            p={p}
            isOpen={open === i}
            onRest={() => later(i)}
            onLeave={() => clearTimeout(rest.current)}
            onOpen={() => now(i)}
          />
        ))}
      </ul>
    </div>
  );
}
