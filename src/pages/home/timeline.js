import { colours } from "../../lib/pixel.js";

const FIRST_YEAR = 2026;

export const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function spanEnd({ year, from, to }) {
  if (to < from) return (year + 1) * 12 + to - 1;
  return year * 12 + to - 1;
}

function spansOf(role, nowIndex) {
  return (role.months || []).map((period) => {
    const start = period.year * 12 + period.from - 1;
    if (period.to == null) return [start, nowIndex];
    return [start, spanEnd(period)];
  });
}

export function holds(spans, month) {
  return spans.some(([start, end]) => month >= start && month <= end);
}

export function shade(count) {
  return [colours.faint, colours.mid, colours.dark, colours.ink][Math.min(count, 3)];
}

export function buildTimeline(roles) {
  const now = new Date();
  const nowIndex = now.getFullYear() * 12 + now.getMonth();
  const years = [];
  for (let year = FIRST_YEAR; year <= now.getFullYear(); year++) years.push(year);
  return { years, nowIndex, spans: roles.map((role) => spansOf(role, nowIndex)) };
}
