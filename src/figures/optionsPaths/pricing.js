export const SPOT = 42;
export const MATURITY = 0.5;
export const RATE = 0.1;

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

function standardError(payoffs, mean) {
  if (payoffs.length < 2) return null;
  let squares = 0;
  for (const payoff of payoffs) squares += (payoff - mean) ** 2;
  return Math.sqrt(squares / (payoffs.length - 1) / payoffs.length);
}

export function estimateCall(terminalPrices, strike) {
  if (terminalPrices.length === 0) return null;
  const discount = Math.exp(-RATE * MATURITY);
  const payoffs = terminalPrices.map((price) => Math.max(price - strike, 0));
  const mean = payoffs.reduce((sum, payoff) => sum + payoff, 0) / payoffs.length;
  const error = standardError(payoffs, mean);
  return { price: discount * mean, se: error === null ? null : discount * error };
}
