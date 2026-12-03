import { useEffect, useMemo, useRef, useState } from "react";
import { usePixelCanvas, seeded, gaussian, colours } from "../lib/pixel.js";

const S0 = 42;
const T = 0.5;
const R = 0.1;
const SIGMA0 = 0.3;
const RATIO = 2.571;
const PALE = "#DADAD4";
const PALE_ACCENT = "#FFC7B3";
const GUIDE = "#9E9E99";
const MC_N = 4000;
const SIGMA_MIN = 0.05;
const SIGMA_STEP = 0.05;
const SIGMA_CELLS = 18;

const SIZES = {
  hero: { cell: 10, paths: 22 },
  card: { cell: 6, paths: 22 },
  row: { cell: 5, paths: 16 },
};

const mcNormals = (() => {
  const random = seeded(4242);
  const z = new Float64Array(MC_N);
  for (let i = 0; i < MC_N; i++) z[i] = gaussian(random);
  return z;
})();

function erf(x) {
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}

const normalCdf = (x) => 0.5 * (1 + erf(x / Math.SQRT2));

function blackScholesCall(K, sigma) {
  const sq = sigma * Math.sqrt(T);
  const d1 = (Math.log(S0 / K) + (R + 0.5 * sigma * sigma) * T) / sq;
  return S0 * normalCdf(d1) - K * Math.exp(-R * T) * normalCdf(d1 - sq);
}

function monteCarloCall(K, sigma) {
  const drift = (R - 0.5 * sigma * sigma) * T;
  const diffusion = sigma * Math.sqrt(T);
  const discount = Math.exp(-R * T);
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < MC_N; i++) {
    const payoff = Math.max(S0 * Math.exp(drift + diffusion * mcNormals[i]) - K, 0);
    sum += payoff;
    sumSq += payoff * payoff;
  }
  const mean = sum / MC_N;
  const variance = (sumSq - MC_N * mean * mean) / (MC_N - 1);
  return { price: discount * mean, se: discount * Math.sqrt(Math.max(variance, 0) / MC_N) };
}

const f = Math.fround;

function hash(n) {
  const v = f(f(Math.sin(f(n * f(91.3458)))) * f(47453.5453));
  return f(v - Math.floor(v));
}

function noise(x, seed) {
  const whole = Math.floor(x);
  let part = f(x - whole);
  part = f(f(part * part) * f(3 - f(2 * part)));
  const offset = f(seed * f(17.13));
  const a = hash(f(whole + offset));
  const b = hash(f(f(whole + 1) + offset));
  return f(f(a + f(f(b - a) * part)) * 2 - 1);
}

function smoothstep(e0, e1, x) {
  const t = f(Math.min(Math.max(f((x - e0) / (e1 - e0)), 0), 1));
  return f(f(t * t) * f(3 - f(2 * t)));
}

function walk(t, seed) {
  let sum = 0;
  let amplitude = 1;
  let frequency = 3;
  for (let octave = 0; octave < 4; octave++) {
    sum = f(sum + f(amplitude * noise(f(t * frequency), f(seed + f(octave * f(3.7))))));
    amplitude = f(amplitude * f(0.55));
    frequency = f(frequency * f(2.1));
  }
  return f(f(sum * smoothstep(0, f(0.1), t)) * f(Math.sqrt(f(t + f(0.02)))));
}

function level(column, columns, rows, seed, sigma) {
  const t = f(column / columns);
  return f(f(rows * f(0.42)) + f(rows * f(f(f(0.06) * t) + f(f(f(sigma) * f(0.9)) * walk(t, seed)))));
}

const strikePrice = (strike, rows) => Math.round(S0 * Math.exp((strike - rows * 0.42) / rows) * 10) / 10;

function VolTrack({ value, onChange }) {
  const index = Math.round((value - SIGMA_MIN) / SIGMA_STEP);
  const set = (i) => onChange(SIGMA_MIN + Math.min(SIGMA_CELLS - 1, Math.max(0, i)) * SIGMA_STEP);
  const pick = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    set(Math.floor(((e.clientX - box.left) / box.width) * SIGMA_CELLS));
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Volatility"
      aria-valuemin={SIGMA_MIN}
      aria-valuemax={SIGMA_MIN + (SIGMA_CELLS - 1) * SIGMA_STEP}
      aria-valuenow={Number(value.toFixed(2))}
      aria-valuetext={value.toFixed(2)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          set(index + 1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          set(index - 1);
        }
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pick(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons) pick(e);
      }}
      className="flex cursor-pointer touch-none gap-[2px] py-1 outline-offset-2 focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink"
    >
      {Array.from({ length: SIGMA_CELLS }, (_, i) => (
        <span key={i} className={`block h-[10px] w-[6px] ${i === index ? "bg-accent" : i < index ? "bg-ink" : "bg-pale"}`} />
      ))}
    </div>
  );
}

export default function OptionsPaths({ size = "hero" }) {
  const spec = SIZES[size] ?? SIZES.hero;
  const hero = size === "hero";
  const [sigma, setSigma] = useState(SIGMA0);
  const [view, setView] = useState({ K: S0, itm: 0 });
  const live = useRef({ sigma: SIGMA0 });
  const held = useRef(null);
    const lastKey = useRef("");

  useEffect(() => {
    live.current.sigma = sigma;
  }, [sigma]);

  const draw = (ctx, s) => {
    const { cell, pointer } = s;
    const width = Math.floor(s.width);
    const height = Math.floor(s.height);
    const vol = live.current.sigma;
    const columns = Math.floor(width / cell);
    const rows = Math.floor(height / cell);
    ctx.clearRect(0, 0, s.width, s.height);
    if (columns < 2 || rows < 2) return;
    const drawCols = Math.ceil(width / cell);
    const drawRows = Math.ceil(height / cell);

    let place;
    if (pointer.inside) {
      place = { now: Math.floor(pointer.x / cell), strike: Math.floor((height - pointer.y) / cell) };
      if (hero) held.current = place;
    } else {
      place = held.current ?? { now: Math.floor(columns * 0.5), strike: Math.floor(rows * 0.5) };
    }
    const { now, strike } = place;

    const covered = new Uint8Array(drawCols * drawRows);
    let itm = 0;
    for (let seed = 1; seed <= spec.paths; seed++) {
      const here = new Int32Array(drawCols);
      for (let x = 0; x < drawCols; x++) here[x] = Math.floor(level(x, columns, rows, seed, vol));
      const end = Math.floor(level(columns - 1, columns, rows, seed, vol));
      const hit = end >= strike + 1;
      if (hit) itm++;
      const mark = hit ? 2 : 1;
      for (let x = 0; x < drawCols; x++) {
        const before = here[Math.max(x - 1, 0)];
        const lo = Math.max(Math.min(here[x], before), 0);
        const hi = Math.min(Math.max(here[x], before), drawRows - 1);
        for (let y = lo; y <= hi; y++) {
          const at = y * drawCols + x;
          if (covered[at] < mark) covered[at] = mark;
        }
      }
    }

    for (let y = 0; y < drawRows; y++) {
      for (let x = 0; x < drawCols; x++) {
        const v = covered[y * drawCols + x];
        const past = x <= now;
        let tone = null;
        if (v === 2) tone = past ? colours.accent : PALE_ACCENT;
        else if (v === 1) tone = past ? colours.ink : PALE;
        else if ((y === strike && x % 2 === 1) || (x === now && y % 2 === 1)) tone = GUIDE;
        if (!tone) continue;
        ctx.fillStyle = tone;
        ctx.fillRect(x * cell + 1, height - (y + 1) * cell, cell - 1, cell - 1);
      }
    }

    if (hero) {
      const K = strikePrice(strike, rows);
      const key = `${K}:${itm}`;
      if (key !== lastKey.current) {
        lastKey.current = key;
        setView({ K, itm });
      }
    }
  };

  const { ref } = usePixelCanvas(draw, { cell: spec.cell });

  const prices = useMemo(
    () => (hero ? { mc: monteCarloCall(view.K, sigma), bs: blackScholesCall(view.K, sigma) } : null),
    [hero, view.K, sigma],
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
          Fig. 01. {spec.paths} paths drawn as a seeded noise walk. The prices come from {MC_N.toLocaleString("en")} seeded GBM paths and Black–Scholes, with S₀ {S0}, T {T}, r {R.toFixed(2)}.
        </span>
        <span className="label flex items-center gap-3 text-ink-soft">
          Volatility σ
          <VolTrack value={sigma} onChange={setSigma} />
          <span className="text-ink">{sigma.toFixed(2)}</span>
        </span>
      </figcaption>
      <dl className="label mt-3 flex flex-wrap gap-x-8 gap-y-2 text-ink-soft" aria-live="polite">
        <div className="flex items-center gap-2">
          <span className="inline-block h-[8px] w-[8px] bg-accent" aria-hidden="true" />
          <dt>Strike</dt>
          <dd className="text-ink">{view.K.toFixed(1)}</dd>
        </div>
        <div className="flex gap-2">
          <dt>In the money</dt>
          <dd className="text-ink">
            {view.itm} / {spec.paths}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt>Monte Carlo, {MC_N.toLocaleString("en")} paths</dt>
          <dd className="text-ink">
            {prices.mc.price.toFixed(3)} ± {prices.mc.se.toFixed(3)}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt>Black–Scholes</dt>
          <dd className="text-ink">{prices.bs.toFixed(3)}</dd>
        </div>
      </dl>
    </figure>
  );
}
