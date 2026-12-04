import { seeded } from "../../lib/pixel.js";
import { logPricePath } from "../../lab/figures/randomWalk.js";
import { buildPathSet, completeSet } from "../../lab/figures/pathSet.js";
import { contactColumn, coolKnocked, knockDrawnPaths, knockOut } from "../../lab/figures/knockOut.js";
import { MATURITY, RATE } from "./pricing.js";

const PATH_SECONDS = 0.6;
const HOLD_SECONDS = 3;
const START_FROM_BOTTOM = 0.42;

function priceLayout(rows) {
  return { rows, start: Math.round(rows - 1 - rows * START_FROM_BOTTOM), spread: 1, room: rows };
}

function createOptionSet(grid, pathCount, sigma, epoch) {
  const random = seeded(4242 + epoch * 7919);
  const model = { drift: RATE, volatility: sigma, years: MATURITY };
  const walks = Array.from({ length: pathCount }, () => logPricePath(grid.cols, random, model));
  return buildPathSet(grid.cols, walks, priceLayout(grid.rows));
}

export function createSimulation() {
  return { key: "", epoch: 0, set: null, phase: "compute", clock: 0, next: 0, lanes: [] };
}

function enterPhase(simulation, phase) {
  simulation.phase = phase;
  simulation.clock = 0;
}

function staggeredLanes(workers) {
  const stagger = PATH_SECONDS / workers;
  return Array.from({ length: workers }, (_, index) => ({ path: null, clock: -index * stagger }));
}

function startSet(simulation, run) {
  simulation.set = createOptionSet(run.grid, run.pathCount, run.sigma, simulation.epoch);
  simulation.next = 0;
  simulation.lanes = staggeredLanes(run.workers);
  enterPhase(simulation, "compute");
}

function moveHead(set, path, heatAt) {
  const col = path.reached;
  if (contactColumn(set, path, heatAt, col, col + 1) >= 0) knockOut(path, col);
  else path.reached++;
}

function takeJob(simulation, lane) {
  if (simulation.next >= simulation.set.paths.length) return false;
  lane.path = simulation.set.paths[simulation.next];
  simulation.next++;
  return true;
}

function advanceHead(set, lane, heatAt) {
  if (!lane.path.knocked) moveHead(set, lane.path, heatAt);
  if (lane.path.knocked || lane.path.reached >= set.cols) lane.path = null;
}

function stepLane(simulation, lane, seconds, heatAt) {
  const columnSeconds = PATH_SECONDS / simulation.set.cols;
  lane.clock += seconds;
  while (lane.clock >= columnSeconds) {
    if (!lane.path && !takeJob(simulation, lane)) {
      lane.clock = 0;
      return;
    }
    lane.clock -= columnSeconds;
    advanceHead(simulation.set, lane, heatAt);
  }
}

function isDone(simulation) {
  return simulation.next >= simulation.set.paths.length && simulation.lanes.every((lane) => !lane.path);
}

function stepCompute(simulation, seconds, heatAt) {
  for (const lane of simulation.lanes) stepLane(simulation, lane, seconds, heatAt);
  if (isDone(simulation)) enterPhase(simulation, "hold");
}

function stepHold(simulation, seconds, run) {
  simulation.clock += seconds;
  if (simulation.clock < HOLD_SECONDS) return;
  simulation.epoch += 1;
  startSet(simulation, run);
}

function holdComplete(simulation) {
  completeSet(simulation.set);
  simulation.phase = "hold";
}

export function advanceSimulation(simulation, run, seconds, heatAt) {
  const key = `${run.grid.cols}:${run.grid.rows}:${run.pathCount}:${run.workers}:${run.sigma}`;
  if (key !== simulation.key) {
    simulation.key = key;
    startSet(simulation, run);
  }
  if (run.still) {
    holdComplete(simulation);
    return;
  }
  knockDrawnPaths(simulation.set, heatAt);
  coolKnocked(simulation.set, seconds);
  if (simulation.phase === "compute") stepCompute(simulation, seconds, heatAt);
  else stepHold(simulation, seconds, run);
}

export function runningPaths(simulation) {
  if (simulation.phase !== "compute") return [];
  return simulation.lanes.filter((lane) => lane.path).map((lane) => lane.path);
}
