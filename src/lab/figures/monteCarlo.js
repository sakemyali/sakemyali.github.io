import { allStartedKnocked, completeSet, createPathSet } from './pathSet.js'
import { contactColumn, coolKnocked, knockDrawnPaths, knockOut } from './knockOut.js'
import { paintLevels } from './levels.js'

const PATH_SECONDS = 1.15
const HOLD_SECONDS = 3
const FADE_SECONDS = 2.4

function startSet(figure, epoch) {
  figure.epoch = epoch
  figure.set = createPathSet(figure.cols, figure.rows, epoch)
  figure.phase = 'compute'
  figure.clock = 0
  figure.current = 0
  figure.fadeCursor = -1
}

function enterPhase(figure, phase) {
  figure.phase = phase
  figure.clock = 0
}

function finishedFigure(cols, rows) {
  const figure = { cols, rows, levels: new Uint8Array(cols * rows) }
  startSet(figure, 0)
  completeSet(figure.set)
  figure.current = figure.set.paths.length
  enterPhase(figure, 'hold')
  return figure
}

function currentPath(figure) {
  return figure.set.paths[figure.current]
}

function moveHead(set, path, heatAt) {
  const col = path.reached
  if (contactColumn(set, path, heatAt, col, col + 1) >= 0) knockOut(path, col)
  else path.reached++
}

function nextPath(figure) {
  figure.current++
  if (figure.current >= figure.set.paths.length) enterPhase(figure, 'hold')
}

function advanceHead(figure, heatAt) {
  const path = currentPath(figure)
  if (!path.knocked) moveHead(figure.set, path, heatAt)
  if (path.knocked || path.reached >= figure.cols) nextPath(figure)
}

function stepCompute(figure, seconds, heatAt) {
  const columnSeconds = PATH_SECONDS / figure.cols
  figure.clock += seconds
  while (figure.phase === 'compute' && figure.clock >= columnSeconds) {
    figure.clock -= columnSeconds
    advanceHead(figure, heatAt)
  }
}

function stepHold(figure, seconds) {
  figure.clock += seconds
  if (figure.clock >= HOLD_SECONDS) enterPhase(figure, 'fade')
}

function stepFade(figure, seconds) {
  figure.clock += seconds
  figure.fadeCursor = (figure.clock / FADE_SECONDS) * figure.set.paths.length * figure.cols
  if (figure.clock >= FADE_SECONDS) startSet(figure, figure.epoch + 1)
}

function advance(figure, seconds, heatAt) {
  knockDrawnPaths(figure.set, heatAt)
  coolKnocked(figure.set, seconds)
  if (figure.phase === 'compute') stepCompute(figure, seconds, heatAt)
  else if (figure.phase === 'hold') stepHold(figure, seconds)
  else stepFade(figure, seconds)
  if (allStartedKnocked(figure.set)) startSet(figure, figure.epoch + 1)
}

function stepFigure(figure, seconds, heatAt) {
  if (seconds > 0) advance(figure, seconds, heatAt)
  const head = figure.phase === 'compute' ? currentPath(figure) : null
  paintLevels(figure.levels, figure.set, figure.fadeCursor, head)
}

export function createMonteCarlo(cols, rows) {
  const figure = finishedFigure(cols, rows)
  paintLevels(figure.levels, figure.set, figure.fadeCursor, null)
  return {
    step: (seconds, heatAt) => stepFigure(figure, seconds, heatAt),
    level: (col, row) => figure.levels[row * cols + col],
  }
}
