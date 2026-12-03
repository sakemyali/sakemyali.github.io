import { cellSpan, drawOrder, drawnColumns } from './pathSet.js'
import { flareTone, isFlaring } from './knockOut.js'
import { meanRows } from './runningMean.js'

function fillColumn(levels, set, col, top, bottom, tone) {
  for (let row = Math.max(0, top); row <= Math.min(set.rows - 1, bottom); row++) levels[row * set.cols + col] = tone
}

function paintGuide(levels, set) {
  for (let col = 1; col < set.cols; col += 2) levels[set.start * set.cols + col] = 1
}

function cellTone(path, col) {
  return isFlaring(path, col) ? flareTone(path) : path.tone
}

function paintPath(levels, set, path, fadeCursor) {
  for (let col = 0; col < drawnColumns(path); col++) {
    if (drawOrder(set, path, col) <= fadeCursor) continue
    const tone = cellTone(path, col)
    if (!tone) continue
    const { top, bottom } = cellSpan(set, path, col)
    fillColumn(levels, set, col, top, bottom, tone)
  }
}

function paintMean(levels, set, fadeCursor) {
  const rows = meanRows(set, fadeCursor)
  rows.forEach((row, col) => {
    if (row < 0) return
    const before = col > 0 && rows[col - 1] >= 0 ? rows[col - 1] : row
    fillColumn(levels, set, col, Math.min(row, before), Math.max(row, before) + set.extra, 4)
  })
}

function paintHead(levels, set, head) {
  if (!head || head.knocked || head.reached === 0) return
  const col = head.reached - 1
  levels[head.rows[col] * set.cols + col] = 4
}

export function paintLevels(levels, set, fadeCursor, head) {
  levels.fill(0)
  paintGuide(levels, set)
  for (const path of set.paths) paintPath(levels, set, path, fadeCursor)
  paintMean(levels, set, fadeCursor)
  paintHead(levels, set, head)
}
