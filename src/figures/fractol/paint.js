import { colours, fillCell } from '../../lib/pixel.js';
import { fillCounts } from './escape.js';

const BANDS = [colours.faint, colours.pale, colours.mid, colours.dark, colours.accent, colours.ink];
const EDGE = 4;
const INSIDE = 5;
const ESCAPE_BANDS = 4;

export function bandOf(count, limit, lowest) {
  if (count >= limit) return INSIDE;
  const t = Math.log(count - lowest + 1) / Math.log(limit - lowest + 1);
  return Math.min(ESCAPE_BANDS - 1, Math.floor(t * ESCAPE_BANDS));
}

export function createRaster() {
  return { key: '', counts: new Int32Array(0), bands: new Uint8Array(0), canvas: null };
}

function ensureBuffers(raster, length) {
  if (raster.counts.length >= length) return;
  raster.counts = new Int32Array(length);
  raster.bands = new Uint8Array(length);
}

function lowestCount(counts, length, limit) {
  let lowest = limit;
  for (let i = 0; i < length; i += 1) if (counts[i] < lowest) lowest = counts[i];
  return lowest;
}

export function touchesInside(counts, cols, rows, index, limit) {
  const col = index % cols;
  return (col > 0 && counts[index - 1] >= limit) || (col < cols - 1 && counts[index + 1] >= limit) || (index >= cols && counts[index - cols] >= limit) || (index < (rows - 1) * cols && counts[index + cols] >= limit);
}

function render(raster, grid, scene, size) {
  const { cols, rows, cell } = grid;
  const length = cols * rows;
  ensureBuffers(raster, length);
  fillCounts(raster.counts, grid, scene.view, scene.set, scene.limit);
  const lowest = lowestCount(raster.counts, length, scene.limit);
  for (let i = 0; i < length; i += 1) {
    const band = bandOf(raster.counts[i], scene.limit, lowest);
    raster.bands[i] = band !== INSIDE && touchesInside(raster.counts, cols, rows, i, scene.limit) ? EDGE : band;
  }
  raster.canvas ??= document.createElement('canvas');
  raster.canvas.width = size.pixelWidth;
  raster.canvas.height = size.pixelHeight;
  const context = raster.canvas.getContext('2d');
  context.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
  for (let band = 0; band < BANDS.length; band += 1) {
    for (let i = 0; i < length; i += 1) if (raster.bands[i] === band) fillCell(context, i % cols, Math.floor(i / cols), cell, BANDS[band]);
  }
}

export function paintFractal(context, frame, raster, scene) {
  const { width, height } = frame;
  const { cell } = scene;
  const ratio = context.getTransform().a || 1;
  const grid = { cols: Math.ceil(width / cell), rows: Math.ceil(height / cell), cell, side: scene.side ?? Math.min(width, height) };
  const size = { ratio, pixelWidth: Math.max(1, Math.round(width * ratio)), pixelHeight: Math.max(1, Math.round(height * ratio)) };
  const { view } = scene;
  const key = `${scene.set}|${scene.limit}|${view.x}|${view.y}|${view.span}|${width}|${height}|${ratio}|${cell}`;
  if (key !== raster.key) {
    render(raster, grid, scene, size);
    raster.key = key;
  }
  context.clearRect(0, 0, width, height);
  context.drawImage(raster.canvas, 0, 0, width, height);
}
