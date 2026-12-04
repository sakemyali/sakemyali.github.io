import { drawnColumns, rowOf } from './pathSet.js'

function isCounted(path, col) {
  return !path.knocked && col < drawnColumns(path)
}

function meanRowAt(set, col) {
  let sum = 0
  let count = 0
  for (const path of set.paths) {
    if (!isCounted(path, col)) continue
    sum += Math.exp(path.logPrices[col])
    count++
  }
  if (count < 2) return -1
  return rowOf(Math.log(sum / count), set.layout)
}

export function meanRows(set) {
  return Array.from({ length: set.cols }, (_, col) => meanRowAt(set, col))
}
