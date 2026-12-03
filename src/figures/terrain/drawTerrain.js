import { colours, fillCell } from '../../lib/pixel.js';
import { elevation } from './elevation.js';
import { fieldCells } from './field.js';

const BANDS = [colours.faint, colours.pale, colours.mid, colours.dark];
const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const FIELD_ALPHA = 0.23;

function isEdge(selected, col, row) {
  return NEIGHBOURS.some(([dx, dy]) => !selected.has(`${col + dx},${row + dy}`));
}

function bandColour(col, row) {
  return BANDS[Math.min(3, Math.floor(elevation(col, row) / 1.5 * 4))];
}

function drawCell(context, frame, selected, col, row) {
  const { cell, pointer } = frame;
  const marked = selected.has(`${col},${row}`);
  const edge = marked && isEdge(selected, col, row);
  fillCell(context, col, row, cell, edge ? colours.accent : bandColour(col, row));
  if (marked && !edge) {
    context.globalAlpha = FIELD_ALPHA;
    fillCell(context, col, row, cell, colours.accent);
    context.globalAlpha = 1;
  }
  if (pointer.inside && pointer.col === col && pointer.row === row) fillCell(context, col, row, cell, colours.accent);
}

export function drawTerrain(context, frame, scene) {
  const { width, height, cols, rows } = frame;
  context.clearRect(0, 0, width, height);
  const sameGrid = cols === scene.dimensions.cols && rows === scene.dimensions.rows;
  const selected = sameGrid ? scene.cells : fieldCells(scene.field, cols, rows);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) drawCell(context, frame, selected, col, row);
  }
}
