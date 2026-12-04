import { barLength } from './layout.js'
import { eachSlot } from './moves.js'
import { tweenPoint } from './tween.js'

const RAIL = 1
const SWEEP_GAP = 0.06
const SWEEP_LIT = 0.25
const SIDE_TONES = { a: 3, b: 2 }
const LIT_TONE = 4

export function createLevels(cols, rows) {
  return { cols, rows, cells: new Uint8Array(cols * rows) }
}

export function levelAt(levels, col, row) {
  if (col < 0 || row < 0 || col >= levels.cols || row >= levels.rows) return 0
  return levels.cells[row * levels.cols + col]
}

function setCell(levels, col, row, tone) {
  if (col < 0 || row < 0 || col >= levels.cols || row >= levels.rows) return
  levels.cells[row * levels.cols + col] = tone
}

function drawRails(levels, layout) {
  for (const col of Object.values(layout.rails)) {
    for (let index = 0; index < layout.count; index++) setCell(levels, col, layout.top + index, RAIL)
  }
}

function isSwept(cycle, index) {
  const from = cycle.sweepFrom + index * SWEEP_GAP
  return cycle.clock >= from && cycle.clock < from + SWEEP_LIT
}

function isLit(cycle, value, index) {
  if (cycle.clock < (cycle.lit.get(value) ?? -Infinity)) return true
  return cycle.phase === 'held' && isSwept(cycle, index)
}

function drawBar(levels, cycle, bar) {
  const point = tweenPoint(cycle.tweens.get(bar.value), cycle.clock)
  const start = Math.round(point.x)
  const row = Math.round(point.row)
  const length = barLength(cycle.layout, bar.value)
  for (let col = start; col < start + length; col++) setCell(levels, col, row, bar.tone)
}

function collectBars(cycle) {
  const bars = []
  eachSlot(cycle.stacks, (value, side, index) => {
    const lit = isLit(cycle, value, index)
    bars.push({ value, lit, tone: lit ? LIT_TONE : SIDE_TONES[side] })
  })
  return bars
}

export function paintCycle(levels, cycle) {
  levels.cells.fill(0)
  drawRails(levels, cycle.layout)
  const bars = collectBars(cycle)
  for (const bar of bars.filter((candidate) => !candidate.lit)) drawBar(levels, cycle, bar)
  for (const bar of bars.filter((candidate) => candidate.lit)) drawBar(levels, cycle, bar)
}
