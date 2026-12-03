import { gaussian, seeded } from "../../lib/pixel.js";

export const SPOT = 42;
export const MATURITY = 0.5;
export const RATE = 0.1;
export const MONTE_CARLO_PATHS = 4000;

function drawNormals() {
  const random = seeded(4242);
  const normals = new Float64Array(MONTE_CARLO_PATHS);
  for (let index = 0; index < MONTE_CARLO_PATHS; index++) normals[index] = gaussian(random);
  return normals;
}

const normals = drawNormals();

function erf(x) {
  const sign = Math.sign(x);
  const magnitude = Math.abs(x);
  const term = 1 / (1 + 0.3275911 * magnitude);
  const result =
    1 - ((((1.061405429 * term - 1.453152027) * term + 1.421413741) * term - 0.284496736) * term + 0.254829592) * term * Math.exp(-magnitude * magnitude);
  return sign * result;
}

function normalCdf(x) {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}

export function blackScholesCall(strike, sigma) {
  const spread = sigma * Math.sqrt(MATURITY);
  const d1 = (Math.log(SPOT / strike) + (RATE + 0.5 * sigma * sigma) * MATURITY) / spread;
  return SPOT * normalCdf(d1) - strike * Math.exp(-RATE * MATURITY) * normalCdf(d1 - spread);
}

export function monteCarloCall(strike, sigma) {
  const drift = (RATE - 0.5 * sigma * sigma) * MATURITY;
  const diffusion = sigma * Math.sqrt(MATURITY);
  const discount = Math.exp(-RATE * MATURITY);
  let sum = 0;
  let sumOfSquares = 0;
  for (let index = 0; index < MONTE_CARLO_PATHS; index++) {
    const payoff = Math.max(SPOT * Math.exp(drift + diffusion * normals[index]) - strike, 0);
    sum += payoff;
    sumOfSquares += payoff * payoff;
  }
  const mean = sum / MONTE_CARLO_PATHS;
  const variance = (sumOfSquares - MONTE_CARLO_PATHS * mean * mean) / (MONTE_CARLO_PATHS - 1);
  return { price: discount * mean, se: discount * Math.sqrt(Math.max(variance, 0) / MONTE_CARLO_PATHS) };
}

export function strikePrice(strikeRow, rows) {
  return Math.round(SPOT * Math.exp((strikeRow - rows * 0.42) / rows) * 10) / 10;
}
