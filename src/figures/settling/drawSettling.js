import { colours, fillCell } from '../../lib/pixel.js';
import { meanAt, SECONDS } from './means.js';

export const METHOD_COLOURS = { plain: colours.mid, classical: colours.ink, network: colours.accent };
export const REFERENCE_COLOUR = colours.pale;

const FONT = '12px "Geist Mono", ui-monospace, monospace';

function paintTrace(context, grid, name, reach, clock) {
  let last = null;
  for (let col = 0; col < grid.cols; col += 1) {
    const time = ((col + 1) / grid.cols) * SECONDS;
    if (time > clock + SECONDS / grid.cols) return;
    const mean = meanAt(name, Math.min(time, clock));
    if (!mean) continue;
    const row = Math.round(grid.middle - (mean.offset / reach) * grid.middle);
    const from = last === null ? row : Math.min(row, last < row ? last + 1 : last - 1);
    const to = last === null ? row : Math.max(row, last < row ? last + 1 : last - 1);
    const [top, bottom] = last === row ? [row, row] : [from, to];
    for (let at = Math.max(0, top); at <= Math.min(grid.rows - 1, bottom); at += 1) fillCell(context, col, at, grid.cell, METHOD_COLOURS[name]);
    last = row;
  }
}

function write(context, text, x, y, baseline) {
  context.textBaseline = baseline;
  context.fillText(text, x, y);
}

export function drawSettling(context, frame, { names, reach, clock, cell, small }) {
  const rows = Math.floor((frame.height / cell - 1) / 2) * 2 + 1;
  const grid = { cell, rows, cols: Math.floor(frame.width / cell), middle: (rows - 1) / 2 };
  context.clearRect(0, 0, frame.width, frame.height);
  for (let col = 0; col < grid.cols; col += 1) fillCell(context, col, grid.middle, cell, REFERENCE_COLOUR);
  for (const name of names) paintTrace(context, grid, name, reach, clock);
  if (small) return;
  context.font = FONT;
  context.fillStyle = colours.dark;
  context.textAlign = 'right';
  write(context, `+${reach} from reference`, frame.width, 2, 'top');
  write(context, `−${reach} from reference`, frame.width, rows * cell - 2, 'bottom');
}
