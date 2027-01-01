import DATA from './pricings.json';

export const REFERENCE = DATA.reference;
export const REFERENCE_ERROR = DATA.referenceError;
export const SETUP_SECONDS = DATA.runs.network.setup;

function running({ prices, micros }) {
  let time = 0;
  let mean = 0;
  let squares = 0;
  return prices.map((price, index) => {
    const offset = price - REFERENCE;
    const before = offset - mean;
    time += micros[index] / 1e6;
    mean += before / (index + 1);
    squares += before * (offset - mean);
    return { time, count: index + 1, offset: mean, error: index ? Math.sqrt(squares / index / (index + 1)) : null };
  });
}

export const MEANS = Object.fromEntries(Object.entries(DATA.runs).map(([name, run]) => [name, running(run)]));
export const SECONDS = Math.max(...Object.values(MEANS).map((means) => means.at(-1).time));

export function meanAt(name, time) {
  const means = MEANS[name];
  const next = means.findIndex((mean) => mean.time > time);
  return next === -1 ? means.at(-1) : (means[next - 1] ?? null);
}
