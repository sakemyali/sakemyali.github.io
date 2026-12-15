import { CAMPUS, FRIENDS, ME, PEOPLE } from './samples.js';
import { CLUSTERS, dayBars, occupancy, seatOf } from './cluster.js';
import { START_WIRE, trace } from './trace.js';

export const START_VIEW = { kind: 'map', cluster: 'c1', focus: null };
export const DEMO = ['cluster c1', 'friends', 'me', 'campus', 'logtime'];

export function viewAfter(view, command) {
  if (command.startsWith('cluster ')) return { kind: 'map', cluster: command.slice(8), focus: null };
  if (command === 'friends') return { kind: 'map', cluster: view.kind === 'map' ? view.cluster : 'c1', focus: 'friends' };
  if (command === 'me') return { kind: 'map', cluster: seatOf(ME).cluster, focus: 'me' };
  if (command === 'campus' || command === 'logtime') return { kind: command };
  return view;
}

function campusLine() {
  const names = Object.keys(CLUSTERS);
  const counts = names.map(occupancy);
  const taken = counts.reduce((sum, count) => sum + count.taken, 0);
  const total = counts.reduce((sum, count) => sum + count.total, 0);
  return `${CAMPUS} · ${names.length} clusters · ${taken} of ${total} seats taken`;
}

export function resultLine(command, view) {
  if (command === 'login') return `✓ logged in as ${ME}`;
  if (command === 'me') return `${ME} · ${PEOPLE[ME]}`;
  if (command === 'friends') return FRIENDS.map((login) => `${login} ${PEOPLE[login]}`).join(' · ');
  if (command === 'campus') return campusLine();
  if (command === 'logtime') return `${ME} · 14 days · ${dayBars(ME).reduce((sum, bar) => sum + bar.hours, 0)} h`;
  const { taken, total } = occupancy(view.cluster);
  return `cluster ${view.cluster} · ${taken} of ${total} seats taken`;
}

export function failedOutput(failure) {
  if (failure.startsWith('401')) return `error: ${failure}. The retry was already spent, so the call failed and the token was left as it is.`;
  return `error: ${failure}. Try again in a moment.`;
}

export function runCommand(view, wire, command) {
  const trip = trace(command, wire);
  const to = trip.failure ? view : viewAfter(view, command);
  const line = trip.failure ? failedOutput(trip.failure) : resultLine(command, to);
  return { wire: trip.wire, run: { command, steps: trip.steps, note: trip.note, failure: trip.failure, line, from: view, to } };
}

export function demoRuns() {
  let view = START_VIEW;
  let wire = START_WIRE;
  return DEMO.map((command) => {
    const next = runCommand(view, wire, command);
    view = next.run.to;
    wire = next.wire;
    return next.run;
  });
}
