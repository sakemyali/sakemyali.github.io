import RUNS from './runs.json';

export { RUNS };
export const SEATS = 5;
export const SLOWDOWN = 4;

const STATES = { eat: 'eating', sleep: 'sleeping', think: 'thinking', died: 'died' };

export function forksOf(seat) {
  return [(seat + SEATS - 1) % SEATS, seat];
}

export function deathOf(run) {
  const [ms, kind, id] = run.events.at(-1);
  return kind === 'died' ? { ms, id } : null;
}

export function clockAt(run, elapsed) {
  const ms = Math.floor(elapsed / SLOWDOWN);
  return deathOf(run) ? Math.min(ms, run.end) : ms % run.end;
}

export function tableAt(run, clock) {
  const seats = Array.from({ length: SEATS }, () => ({ state: 'thinking', lastMeal: 0 }));
  const forks = Array(SEATS).fill(null);
  for (const [ms, kind, id] of run.events) {
    if (ms > clock) break;
    const seat = id - 1;
    if (kind === 'fork') for (const fork of forksOf(seat)) forks[fork] = seat;
    if (kind === 'sleep') for (const fork of forksOf(seat)) if (forks[fork] === seat) forks[fork] = null;
    if (kind === 'eat') seats[seat].lastMeal = ms;
    if (STATES[kind]) seats[seat].state = STATES[kind];
  }
  return { seats: seats.map((seat) => ({ ...seat, hunger: Math.min(1, (clock - seat.lastMeal) / run.timeToDie) })), forks };
}
