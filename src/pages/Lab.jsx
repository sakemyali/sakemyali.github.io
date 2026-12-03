import { useEffect, useRef, useState } from "react";
import { createEngine } from "../lab/engine.js";
import { VARIANTS } from "../lab/variants.js";
import { PALETTES, swatches } from "../lab/colour.js";
import { reducedMotion } from "../lib/pixel.js";

const VARIANT_KEYS = "123456";
const PALETTE_KEYS = "qwer";
const TOGGLE_KEY = "h";

function chip(pressed) {
  const state = pressed ? "border-ink bg-ink text-page" : "border-line bg-page text-ink hover:bg-pale";
  return `flex shrink-0 cursor-pointer items-center gap-2 border px-2 py-1 font-mono text-xs transition-colors duration-150 ${state}`;
}

function isTyping(target) {
  return target instanceof Element && Boolean(target.closest("input, textarea, select, [contenteditable]"));
}

function handleShortcut(event, { setVariant, setPalette, setOpen }) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.key.length !== 1) return;
  if (isTyping(event.target)) return;
  const key = event.key.toLowerCase();
  const variantIndex = VARIANT_KEYS.indexOf(key);
  const paletteIndex = PALETTE_KEYS.indexOf(key);
  if (variantIndex >= 0) setVariant(variantIndex);
  if (paletteIndex >= 0) setPalette(paletteIndex);
  if (key === TOGGLE_KEY) setOpen((wasOpen) => !wasOpen);
}

export default function Lab() {
  const canvas = useRef(null);
  const engine = useRef(null);
  const strip = useRef(null);
  const [variant, setVariant] = useState(4);
  const [palette, setPalette] = useState(0);
  const [open, setOpen] = useState(true);
  const [stripHeight, setStripHeight] = useState(0);
  const [reduced] = useState(reducedMotion);

  useEffect(() => {
    document.title = "Lab · Moulay Ali";
  }, []);

  useEffect(() => {
    const live = createEngine(canvas.current, { variant: VARIANTS[4], palette: PALETTES[0], reduced });
    engine.current = live;
    return () => {
      live.destroy();
      engine.current = null;
    };
  }, [reduced]);

  useEffect(() => {
    engine.current?.setVariant(VARIANTS[variant]);
  }, [variant]);

  useEffect(() => {
    engine.current?.setPalette(PALETTES[palette]);
  }, [palette]);

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setStripHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    engine.current?.measure();
  }, [stripHeight, open]);

  useEffect(() => {
    const onKey = (event) => handleShortcut(event, { setVariant, setPalette, setOpen });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const current = VARIANTS[variant];

  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full bg-page" />
      <div className="wrap pt-28" style={{ paddingBottom: (open ? stripHeight : 48) + 48 }}>
        <div className="max-w-[760px]">
          <p data-lab-text className="label text-ink-soft">
            Lab · background sample
          </p>
          <h1 data-lab-text className="mt-3 text-[40px] leading-[1.05] tracking-tight text-ink md:text-[64px]">
            Cells that light up, then cool down.
          </h1>
          <p data-lab-text className="mt-6 max-w-[60ch] text-[15px] leading-relaxed text-ink-soft">
            Sample text. This paragraph sits where body copy would sit on a page, so the background can be judged around real words
            at reading size. Move the pointer and it leaves a short trail of heat that fades within a moment. Click anywhere above the controls
            to set off the current variant, or hold for up to two seconds to make it stronger.
          </p>
        </div>
      </div>

      <aside
        ref={strip}
        data-lab-skip
        aria-label="Background lab controls"
        hidden={!open}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page"
      >
        <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-2 py-2">
          <div role="group" aria-label="Variant" className="-mx-1 flex max-w-[calc(100%+0.5rem)] gap-1 overflow-x-auto px-1 md:flex-wrap">
            {VARIANTS.map((entry, i) => (
              <button
                key={entry.key}
                type="button"
                aria-pressed={i === variant}
                aria-keyshortcuts={VARIANT_KEYS[i]}
                onClick={() => setVariant(i)}
                className={chip(i === variant)}
              >
                <span className={i === variant ? "text-page" : "text-ink-soft"}>{VARIANT_KEYS[i]}</span>
                {entry.name}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Palette" className="flex flex-wrap gap-1">
            {PALETTES.map((entry, i) => (
              <button
                key={entry.key}
                type="button"
                aria-pressed={i === palette}
                aria-keyshortcuts={PALETTE_KEYS[i]}
                aria-label={`${entry.name} palette: ${entry.note}`}
                title={`${entry.name}: ${entry.note}`}
                onClick={() => setPalette(i)}
                className={chip(i === palette)}
              >
                <span className={i === palette ? "text-page" : "text-ink-soft"}>{PALETTE_KEYS[i].toUpperCase()}</span>
                <span className="flex gap-[2px]" aria-hidden="true">
                  {swatches(entry).map((hex) => (
                    <span key={hex} className="block h-[10px] w-[10px]" style={{ background: hex }} />
                  ))}
                </span>
              </button>
            ))}
          </div>
          <p className="min-w-0 flex-1 basis-[300px] text-[13px] leading-snug text-ink-soft" aria-live="polite">
            <span className="text-ink">{current.name}.</span> {current.line}{" "}
            <span className="font-mono text-xs">Colour shows {current.colour}.</span>
            {reduced && <span className="font-mono text-xs"> Reduced motion is on: a click shows a still pattern.</span>}
          </p>
          <button type="button" onClick={() => setOpen(false)} aria-keyshortcuts={TOGGLE_KEY} className={chip(false)}>
            <span className="text-ink-soft">H</span>
            Hide
          </button>
        </div>
      </aside>
      {!open && (
        <button
          type="button"
          data-lab-skip
          onClick={() => setOpen(true)}
          aria-keyshortcuts={TOGGLE_KEY}
          className={`fixed bottom-3 left-3 z-10 ${chip(false)}`}
        >
          <span className="text-ink-soft">H</span>
          Show controls
        </button>
      )}
    </>
  );
}
