const RUNG_TONE = 1
const RUNG_DEPTH = -2

export function createLevels(cols, rows) {
  return { cols, rows, tone: new Uint8Array(cols * rows), depth: new Float32Array(cols * rows) }
}

export function clearLevels(levels) {
  levels.tone.fill(0)
  levels.depth.fill(-Infinity)
}

export function plot(levels, col, row, tone, depth) {
  const x = Math.round(col)
  const y = Math.round(row)
  if (x < 0 || y < 0 || x >= levels.cols || y >= levels.rows) return
  const cell = y * levels.cols + x
  if (depth <= levels.depth[cell]) return
  levels.tone[cell] = tone
  levels.depth[cell] = depth
}

export function plotRung(levels, col, span) {
  for (let row = Math.ceil(span.top) + 1; row < Math.floor(span.bottom); row += 2) plot(levels, col, row, RUNG_TONE, RUNG_DEPTH)
}

export function levelAt(levels, col, row) {
  return levels.tone[row * levels.cols + col]
}
