const HOT = 0.45
const WINDOW = 0.6
const ROW_SHARE = 0.3
const ROWS_NEEDED = 0.7

export function createKnock(cols, rows) {
  return { cols, rows, struck: new Float64Array(cols * rows).fill(-Infinity), armed: true }
}

function isCold(knock, heatAt) {
  for (let row = 0; row < knock.rows; row++) {
    for (let col = 0; col < knock.cols; col++) {
      if (heatAt(col, row) >= HOT) return false
    }
  }
  return true
}

function recordStrikes(knock, heatAt, clock) {
  for (let row = 0; row < knock.rows; row++) {
    for (let col = 0; col < knock.cols; col++) {
      if (heatAt(col, row) >= HOT) knock.struck[row * knock.cols + col] = clock
    }
  }
}

export function sense(knock, heatAt, clock) {
  if (knock.armed) recordStrikes(knock, heatAt, clock)
  else knock.armed = isCold(knock, heatAt)
}

function isRowStruck(knock, row, clock) {
  let struck = 0
  for (let col = 0; col < knock.cols; col++) {
    if (clock - knock.struck[row * knock.cols + col] <= WINDOW) struck++
  }
  return struck >= knock.cols * ROW_SHARE
}

export function isKnocked(knock, clock) {
  if (!knock.armed) return false
  let rowsStruck = 0
  for (let row = 0; row < knock.rows; row++) {
    if (isRowStruck(knock, row, clock)) rowsStruck++
  }
  return rowsStruck >= Math.ceil(knock.rows * ROWS_NEEDED)
}

export function disarm(knock) {
  knock.armed = false
  knock.struck.fill(-Infinity)
}
