import { colours } from "../../lib/pixel.js";
import { cellSpan, drawnColumns, stepSpan } from "../../lab/figures/pathSet.js";
import { flareTone, isFlaring } from "../../lab/figures/knockOut.js";
import { meanRows } from "../../lab/figures/runningMean.js";
import { advanceSimulation, runningPaths } from "./simulation.js";
import { isFinished, readSet, strikePrice, terminalPrice } from "./reading.js";
import { paintBarrier, pointerHeat } from "./barrier.js";

const FINISHED = "#DADAD4";
const MAX_SECONDS = 0.1;
const FLARE_COLOURS = [null, null, colours.mid, colours.dark, colours.accent];

function elapsed(scene, time) {
  const seconds = scene.time === null ? 0 : time - scene.time;
  scene.time = time;
  return Math.max(0, Math.min(MAX_SECONDS, seconds));
}

function pickStrikeRow(pointer, grid, scene, hero) {
  if (!pointer.inside) return Math.min(grid.rows - 1, scene.held ?? grid.rows - 1 - Math.floor(grid.rows * 0.5));
  const row = Math.floor(pointer.y / grid.cell);
  if (hero) scene.held = row;
  return row;
}

function fillColumn(context, grid, col, span, colour) {
  context.fillStyle = colour;
  for (let row = Math.max(0, span.top); row <= Math.min(grid.rows - 1, span.bottom); row++) {
    context.fillRect(col * grid.cell + 1, row * grid.cell, grid.cell - 1, grid.cell - 1);
  }
}

function paintStrike(context, grid, strikeRow) {
  for (let col = 1; col < grid.cols; col += 2) fillColumn(context, grid, col, { top: strikeRow, bottom: strikeRow }, colours.dark);
}

function cellColour(path, col, colour) {
  if (isFlaring(path, col)) return FLARE_COLOURS[flareTone(path)];
  return colour;
}

function paintPath(context, grid, set, path, colour) {
  for (let col = 0; col < drawnColumns(path); col++) {
    const shade = cellColour(path, col, colour);
    if (shade) fillColumn(context, grid, col, cellSpan(set, path, col), shade);
  }
}

function isDrawnBehind(set, path, running) {
  return !running.includes(path) && (path.knocked || isFinished(set, path));
}

function paintMean(context, grid, set) {
  const rows = meanRows(set);
  rows.forEach((row, col) => {
    if (row < 0) return;
    const before = col > 0 && rows[col - 1] >= 0 ? rows[col - 1] : row;
    fillColumn(context, grid, col, stepSpan(row, before), colours.accent);
  });
}

function endColour(path, strike) {
  return terminalPrice(path) > strike ? colours.accent : colours.dark;
}

function paintEnds(context, grid, set, strike) {
  const col = set.cols - 1;
  for (const path of set.paths) {
    if (!isFinished(set, path)) continue;
    fillColumn(context, grid, col, { top: path.rows[col], bottom: path.rows[col] }, endColour(path, strike));
  }
}

function paintSet(context, grid, simulation, strikeRow, strike) {
  const { set } = simulation;
  const running = runningPaths(simulation);
  for (const path of set.paths) if (isDrawnBehind(set, path, running)) paintPath(context, grid, set, path, FINISHED);
  paintStrike(context, grid, strikeRow);
  paintMean(context, grid, set);
  for (const path of running) paintPath(context, grid, set, path, colours.ink);
  paintEnds(context, grid, set, strike);
}

export function drawPaths(context, frame, scene, run) {
  const grid = { cell: frame.cell, cols: frame.cols, rows: frame.rows };
  if (grid.cols < 2 || grid.rows < 2) return null;
  const { simulation } = scene;
  const heatAt = pointerHeat(frame.pointer, grid, !run.still);
  advanceSimulation(simulation, { grid, pathCount: run.pathCount, workers: run.workers, sigma: scene.sigma, still: run.still }, elapsed(scene, frame.time), heatAt);
  const strikeRow = pickStrikeRow(frame.pointer, grid, scene, run.hero);
  const strike = strikePrice(strikeRow, simulation.set.layout);
  paintSet(context, grid, simulation, strikeRow, strike);
  if (!run.still) paintBarrier(context, grid, frame.pointer, heatAt);
  return readSet(simulation.set, strike);
}
