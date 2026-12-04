function estimateText(estimate) {
  if (!estimate) return "—";
  if (estimate.se === null) return estimate.price.toFixed(3);
  return `${estimate.price.toFixed(3)} ± ${estimate.se.toFixed(3)}`;
}

export function Readout({ view, pathCount, blackScholes }) {
  return (
    <dl className="label mt-3 flex flex-wrap gap-x-8 gap-y-2 text-ink-soft">
      <div className="flex items-center gap-2">
        <span className="inline-block h-[8px] w-[8px] bg-accent" aria-hidden="true" />
        <dt>Strike</dt>
        <dd className="text-ink">{view.strike.toFixed(1)}</dd>
      </div>
      <div className="flex gap-2">
        <dt>In the money</dt>
        <dd className="text-ink">
          {view.inTheMoney} / {view.finished}
        </dd>
      </div>
      <div className="flex gap-2">
        <dt>
          Monte Carlo, {view.finished} of {pathCount} paths
        </dt>
        <dd className="text-ink">{estimateText(view.estimate)}</dd>
      </div>
      <div className="flex gap-2">
        <dt>Black–Scholes</dt>
        <dd className="text-ink">{blackScholes.toFixed(3)}</dd>
      </div>
    </dl>
  );
}
