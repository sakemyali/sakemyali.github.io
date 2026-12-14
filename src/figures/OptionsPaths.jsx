import { useEffect, useMemo, useRef, useState } from "react";
import { reducedMotion, usePixelCanvas } from "../lib/pixel.js";
import { blackScholesCall, MATURITY, RATE, SPOT } from "./optionsPaths/pricing.js";
import { drawPaths } from "./optionsPaths/drawPaths.js";
import { createSimulation } from "./optionsPaths/simulation.js";
import { VolatilityChoice } from "./optionsPaths/VolatilityChoice.jsx";
import { Readout } from "./optionsPaths/Readout.jsx";

const SIGMA_START = 0.3;
const RATIO = 2.571;

const SIZES = {
  hero: { cell: 10, paths: 24, workers: 5 },
  card: { cell: 6, paths: 14, workers: 3 },
  row: { cell: 5, paths: 10, workers: 2 },
};
const EMPTY_VIEW = { strike: SPOT, finished: 0, inTheMoney: 0, estimate: null };

export default function OptionsPaths({ size = "hero" }) {
  const spec = SIZES[size] ?? SIZES.hero;
  const hero = size === "hero";
  const [sigma, setSigma] = useState(SIGMA_START);
  const [view, setView] = useState(EMPTY_VIEW);
  const scene = useRef({ sigma: SIGMA_START, held: null, lastKey: "", time: null, simulation: createSimulation() });

  useEffect(() => {
    scene.current.sigma = sigma;
  }, [sigma]);

  const draw = (context, frame) => {
    const reading = drawPaths(context, frame, scene.current, { pathCount: spec.paths, workers: spec.workers, hero, still: reducedMotion() });
    if (!hero || !reading) return;
    const key = `${reading.strike}:${reading.finished}:${reading.inTheMoney}`;
    if (key === scene.current.lastKey) return;
    scene.current.lastKey = key;
    setView(reading);
  };

  const { ref } = usePixelCanvas(draw, { cell: spec.cell });

  const blackScholes = useMemo(() => blackScholesCall(view.strike, sigma), [view.strike, sigma]);

  const canvas = (
    <canvas
      ref={ref}
      role="img"
      aria-label={`${spec.paths} price paths simulated ${spec.workers} at a time from one start; paths that finish above the strike end on an accent cell`}
      className="block w-full touch-none"
      style={{ aspectRatio: RATIO }}
    />
  );

  if (!hero) return canvas;

  return (
    <figure className="w-full">
      {canvas}
      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-3">
        <span className="font-mono text-xs leading-relaxed text-ink-soft">
          Fig. 01. {spec.paths} seeded GBM paths, {spec.workers} at a time, with S₀ {SPOT}, T {MATURITY}, r {RATE.toFixed(2)}. The estimate and its standard error update as each path finishes, with Black–Scholes beside it for comparison, and your pointer acts as a barrier, so any path that touches it is knocked out and left out of the estimate.
        </span>
        <span className="label flex items-center gap-3 text-ink-soft">
          Volatility σ
          <VolatilityChoice value={sigma} onChange={setSigma} />
        </span>
      </figcaption>
      <Readout view={view} pathCount={spec.paths} blackScholes={blackScholes} />
    </figure>
  );
}
