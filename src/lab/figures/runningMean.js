import { drawOrder, drawnColumns, rowOf } from './pathSet.js'

function isCounted(set, path, col, fadeCursor) {
  return !path.knocked && col < drawnColumns(path) && drawOrder(set, path, col) > fadeCursor
}

function meanRowAt(set, col, fadeCursor) {
  let sum = 0
  let count = 0
  for (const path of set.paths) {
    if (!isCounted(set, path, col, fadeCursor)) continue
    sum += Math.exp(path.logPrices[col])
    count++
  }
  if (count < 2) return -1
  return rowOf(Math.log(sum / count), set.layout)
}

export function meanRows(set, fadeCursor) {
  return Array.from({ length: set.cols }, (_, col) => meanRowAt(set, col, fadeCursor))
}
