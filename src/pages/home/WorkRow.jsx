import { useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GlitchBox, MorphLink, useMorph } from "../../ui/index.js";
import { Figure } from "../../figures/index.jsx";
import { isOnScreen } from "../../ui/layout/scroll.js";
import { EASE, WORK_COLS } from "./layout.js";
import WorkFacts from "./WorkFacts.jsx";
import WorkProofs from "./WorkProofs.jsx";

function openFromRow(event, nameLink, navigate, page) {
  if (event.target.closest("a, button")) return;
  if (nameLink) nameLink.click();
  else navigate(page);
}

function revealIfOffScreen(row) {
  if (!row || isOnScreen(row)) return;
  row.scrollIntoView({ block: "center" });
}

function WorkTitle({ project, isOpen, page, morphKey, morph, nameRef }) {
  return (
    <div className="flex items-baseline gap-4 lg:contents">
      <span data-field-clear="" className={`label inline-flex items-center gap-2 transition-colors ${EASE} ${isOpen ? "text-ink" : "text-ink-soft"}`}>
        <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 bg-accent transition-opacity ${EASE} ${isOpen ? "opacity-100" : "opacity-0"}`} />
        {project.no}
      </span>
      <span data-field-clear="">
        <MorphLink ref={nameRef} to={page} morph={morphKey} style={morph.title} className="inline-block text-lg text-ink underline-offset-4 hover:underline">
          {project.name}
        </MorphLink>
        <span className="label mt-1 block text-ink-faint">{project.authorship}</span>
      </span>
    </div>
  );
}

function WorkFigure({ slug, morph }) {
  return (
    <div className="w-full max-w-[240px] md:col-start-2 md:row-span-2 md:row-start-1 md:max-w-none lg:col-start-4 lg:row-span-1">
      <GlitchBox className="w-full">
        <div style={morph.figure}>
          <Figure slug={slug} size="row" />
        </div>
      </GlitchBox>
    </div>
  );
}

export default function WorkRow({ project, isOpen, onRest, onLeave, onOpen }) {
  const morphKey = `project-${project.slug}`;
  const page = `/project/${project.slug}`;
  const morph = useMorph(morphKey);
  const [back] = useState(morph.active);
  const rowRef = useRef(null);
  const nameRef = useRef(null);
  const navigate = useNavigate();

  useLayoutEffect(() => {
    if (!back || window.location.hash) return;
    queueMicrotask(() => revealIfOffScreen(rowRef.current));
  }, [back]);

  return (
    <li
      ref={rowRef}
      style={morph.box}
      onMouseEnter={onRest}
      onMouseLeave={onLeave}
      onFocus={onOpen}
      onClick={(event) => openFromRow(event, nameRef.current, navigate, page)}
      className="cursor-pointer border-b border-line"
    >
      <div className={`grid gap-4 py-6 ${WORK_COLS}`}>
        <WorkTitle project={project} isOpen={isOpen} page={page} morphKey={morphKey} morph={morph} nameRef={nameRef} />
        <WorkFacts project={project} page={page} morphKey={morphKey} />
        <WorkFigure slug={project.slug} morph={morph} />
      </div>
      <WorkProofs proofs={project.proofs} isOpen={isOpen} />
    </li>
  );
}
