import { estimateCall, SPOT } from "./pricing.js";

function logPriceOf(row, layout) {
  return ((layout.start - row) / layout.room) * layout.spread;
}

export function strikePrice(row, layout) {
  return Math.round(SPOT * Math.exp(logPriceOf(row, layout)) * 10) / 10;
}

export function terminalPrice(path) {
  return SPOT * Math.exp(path.logPrices[path.logPrices.length - 1]);
}

export function isFinished(set, path) {
  return !path.knocked && path.reached >= set.cols;
}

export function readSet(set, strike) {
  const prices = set.paths.filter((path) => isFinished(set, path)).map(terminalPrice);
  return {
    strike,
    finished: prices.length,
    inTheMoney: prices.filter((price) => price > strike).length,
    estimate: estimateCall(prices, strike),
  };
}
