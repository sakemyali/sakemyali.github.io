import { MONTE_CARLO_PATHS } from "./pricing.js";

export function Readout({ view, pathCount, prices }) {
  return (
    <dl className="label mt-3 flex flex-wrap gap-x-8 gap-y-2 text-ink-soft" aria-live="polite">
      <div className="flex items-center gap-2">
        <span className="inline-block h-[8px] w-[8px] bg-accent" aria-hidden="true" />
        <dt>Strike</dt>
        <dd className="text-ink">{view.strike.toFixed(1)}</dd>
      </div>
      <div className="flex gap-2">
        <dt>In the money</dt>
        <dd className="text-ink">
          {view.inTheMoney} / {pathCount}
        </dd>
      </div>
      <div className="flex gap-2">
        <dt>Monte Carlo, {MONTE_CARLO_PATHS.toLocaleString("en")} paths</dt>
        <dd className="text-ink">
          {prices.monteCarlo.price.toFixed(3)} ± {prices.monteCarlo.se.toFixed(3)}
        </dd>
      </div>
      <div className="flex gap-2">
        <dt>Black–Scholes</dt>
        <dd className="text-ink">{prices.blackScholes.toFixed(3)}</dd>
      </div>
    </dl>
  );
}
