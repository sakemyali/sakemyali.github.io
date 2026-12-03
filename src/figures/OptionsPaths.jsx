import { useEffect, useMemo, useRef, useState } from "react";
import { usePixelCanvas } from "../lib/pixel.js";
import { blackScholesCall, MATURITY, MONTE_CARLO_PATHS, monteCarloCall, RATE, SPOT, strikePrice } from "./optionsPaths/pricing.js";
import { drawPaths } from "./optionsPaths/drawPaths.js";
import { VolTrack } from "./optionsPaths/VolTrack.jsx";
import { Readout } from "./optionsPaths/Readout.jsx";

const SIGMA_START = 0.3;
const RATIO = 2.571;

const SIZES = {
  hero: { cell: 10, paths: 22 },
  card: { cell: 6, paths: 22 },
  row: { cell: 5, paths: 16 },
};

export default function OptionsPaths({ size = "hero" }) {
  const spec = SIZES[size] ?? SIZES.hero;
  const hero = size === "hero";
  const [sigma, setSigma] = useState(SIGMA_START);
  const [view, setView] = useState({ strike: SPOT, inTheMoney: 0 });
  const scene = useRef({ sigma: SIGMA_START, held: null, lastKey: "" });

  useEffect(() => {
    scene.current.sigma = sigma;
  }, [sigma]);

  const draw = (context, frame) => {
    const reading = drawPaths(context, frame, scene.current, spec.paths, hero);
    if (!hero || !reading) return;
    const strike = strikePrice(reading.strikeRow, reading.rows);
    const key = `${strike}:${reading.inTheMoney}`;
    if (key === scene.current.lastKey) return;
    scene.current.lastKey = key;
    setView({ strike, inTheMoney: reading.inTheMoney });
  };

  const { ref } = usePixelCanvas(draw, { cell: spec.cell });

  const prices = useMemo(
    () => (hero ? { monteCarlo: monteCarloCall(view.strike, sigma), blackScholes: blackScholesCall(view.strike, sigma) } : null),
    [hero, view.strike, sigma],
  );

  const canvas = (
    <canvas
      ref={ref}
      role="img"
      aria-label={`${spec.paths} price paths fanning out from one start; paths that finish above the strike are marked`}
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
          Fig. 01. {spec.paths} paths drawn as a seeded noise walk. The prices come from {MONTE_CARLO_PATHS.toLocaleString("en")} seeded GBM paths and Black–Scholes, with S₀ {SPOT}, T {MATURITY}, r {RATE.toFixed(2)}.
        </span>
        <span className="label flex items-center gap-3 text-ink-soft">
          Volatility σ
          <VolTrack value={sigma} onChange={setSigma} />
          <span className="text-ink">{sigma.toFixed(2)}</span>
        </span>
      </figcaption>
      <Readout view={view} pathCount={spec.paths} prices={prices} />
    </figure>
  );
}
