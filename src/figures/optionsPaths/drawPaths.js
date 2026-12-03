import { colours } from "../../lib/pixel.js";
import { level } from "./noiseWalk.js";

const PALE = "#DADAD4";
const PALE_ACCENT = "#FFC7B3";
const GUIDE = "#9E9E99";

function pickPlace(pointer, grid, scene, hero) {
  if (!pointer.inside) {
    return scene.held ?? { now: Math.floor(grid.columns * 0.5), strike: Math.floor(grid.rows * 0.5) };
  }
  const place = { now: Math.floor(pointer.x / grid.cell), strike: Math.floor((grid.height - pointer.y) / grid.cell) };
  if (hero) scene.held = place;
  return place;
}

function pathLevels(seed, grid, sigma) {
  const levels = new Int32Array(grid.drawCols);
  for (let x = 0; x < grid.drawCols; x++) levels[x] = Math.floor(level(x, grid.columns, grid.rows, seed, sigma));
  return levels;
}

function markPath(covered, levels, mark, grid) {
  for (let x = 0; x < grid.drawCols; x++) {
    const before = levels[Math.max(x - 1, 0)];
    const low = Math.max(Math.min(levels[x], before), 0);
    const high = Math.min(Math.max(levels[x], before), grid.drawRows - 1);
    for (let y = low; y <= high; y++) {
      const at = y * grid.drawCols + x;
      if (covered[at] < mark) covered[at] = mark;
    }
  }
}

function coverPaths(grid, strike, pathCount, sigma) {
  const covered = new Uint8Array(grid.drawCols * grid.drawRows);
  let inTheMoney = 0;
  for (let seed = 1; seed <= pathCount; seed++) {
    const end = Math.floor(level(grid.columns - 1, grid.columns, grid.rows, seed, sigma));
    const hit = end >= strike + 1;
    if (hit) inTheMoney++;
    markPath(covered, pathLevels(seed, grid, sigma), hit ? 2 : 1, grid);
  }
  return { covered, inTheMoney };
}

function cellTone(mark, x, y, place) {
  const past = x <= place.now;
  if (mark === 2) return past ? colours.accent : PALE_ACCENT;
  if (mark === 1) return past ? colours.ink : PALE;
  if ((y === place.strike && x % 2 === 1) || (x === place.now && y % 2 === 1)) return GUIDE;
  return null;
}

function paintCells(context, grid, covered, place) {
  for (let y = 0; y < grid.drawRows; y++) {
    for (let x = 0; x < grid.drawCols; x++) {
      const tone = cellTone(covered[y * grid.drawCols + x], x, y, place);
      if (!tone) continue;
      context.fillStyle = tone;
      context.fillRect(x * grid.cell + 1, grid.height - (y + 1) * grid.cell, grid.cell - 1, grid.cell - 1);
    }
  }
}

export function drawPaths(context, frame, scene, pathCount, hero) {
  const { cell, pointer } = frame;
  const width = Math.floor(frame.width);
  const height = Math.floor(frame.height);
  const sigma = scene.sigma;
  const columns = Math.floor(width / cell);
  const rows = Math.floor(height / cell);
  context.clearRect(0, 0, frame.width, frame.height);
  if (columns < 2 || rows < 2) return null;
  const grid = { cell, height, columns, rows, drawCols: Math.ceil(width / cell), drawRows: Math.ceil(height / cell) };
  const place = pickPlace(pointer, grid, scene, hero);
  const { covered, inTheMoney } = coverPaths(grid, place.strike, pathCount, sigma);
  paintCells(context, grid, covered, place);
  return { strikeRow: place.strike, rows, inTheMoney };
}
