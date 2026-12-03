export const CELL = 14;

export const INITIAL_FIELD = [[0.36, 0.28], [0.53, 0.23], [0.66, 0.4], [0.63, 0.69], [0.43, 0.76], [0.32, 0.56]];

const MAX_COORDINATE = 0.999;

export function inField(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [ax, ay] = points[i];
    const [bx, by] = points[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function addInterior(cells, points, cols, rows) {
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (inField((col + 0.5) / cols, (row + 0.5) / rows, points)) cells.add(`${col},${row}`);
    }
  }
}

function addEdge(cells, a, b, cols, rows) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]) * cols, Math.abs(b[1] - a[1]) * rows)));
  for (let step = 0; step <= steps; step += 1) {
    const col = Math.min(cols - 1, Math.max(0, Math.floor((a[0] + (b[0] - a[0]) * step / steps) * cols)));
    const row = Math.min(rows - 1, Math.max(0, Math.floor((a[1] + (b[1] - a[1]) * step / steps) * rows)));
    cells.add(`${col},${row}`);
  }
}

export function fieldCells(points, cols, rows) {
  const cells = new Set();
  addInterior(cells, points, cols, rows);
  for (let i = 0; i < points.length; i += 1) addEdge(cells, points[i], points[(i + 1) % points.length], cols, rows);
  return cells;
}

export function appendPoint(points, next) {
  const last = points.at(-1);
  if (last?.[0] === next[0] && last?.[1] === next[1]) return points;
  return [...points, next];
}

export function keyOffset(key, dimensions) {
  const offsets = {
    ArrowLeft: [-1 / dimensions.cols, 0],
    ArrowRight: [1 / dimensions.cols, 0],
    ArrowUp: [0, -1 / dimensions.rows],
    ArrowDown: [0, 1 / dimensions.rows],
  };
  return offsets[key];
}

function clampCoordinate(value) {
  return Math.max(0, Math.min(MAX_COORDINATE, value));
}

export function shiftField(points, offset) {
  return points.map(([x, y]) => [clampCoordinate(x + offset[0]), clampCoordinate(y + offset[1])]);
}
