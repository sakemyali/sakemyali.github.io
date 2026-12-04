import { shuffled } from '../../../figures/pushSwap/game.js'
import { programMoves } from '../../../figures/pushSwap/program.js'
import { operate } from '../../../figures/pushSwap/stacks.js'
import { slotPoint } from './layout.js'
import { eachSlot, movedValues } from './moves.js'
import { createTween, retarget } from './tween.js'

const BEAT = 0.42
const MOVE = 0.26
const SHUFFLE_MOVE = 0.6
const SHUFFLE_PAUSE = 0.5
const HOLD = 2.6
const START_HOLD = 1
const SEED = 4242

function sortedValues(count) {
  return Array.from({ length: count }, (_, index) => index + 1)
}

export function createCycle(layout) {
  const stacks = { a: sortedValues(layout.count), b: [] }
  const tweens = new Map()
  eachSlot(stacks, (value, side, index) => tweens.set(value, createTween(slotPoint(layout, side, index))))
  return {
    layout,
    stacks,
    tweens,
    lit: new Map(),
    clock: 0,
    seed: SEED,
    phase: 'held',
    until: START_HOLD,
    plan: [],
    index: 0,
    sweepFrom: -Infinity,
  }
}

function placeAll(cycle, time, duration) {
  eachSlot(cycle.stacks, (value, side, index) => {
    const tween = cycle.tweens.get(value)
    const point = slotPoint(cycle.layout, side, index)
    if (tween.to.x === point.x && tween.to.row === point.row) return
    retarget(tween, point, time, duration)
  })
}

function light(cycle, values, until) {
  for (const value of values) cycle.lit.set(value, until)
}

export function shuffle(cycle, time) {
  cycle.seed += 1
  const values = shuffled(cycle.seed, cycle.layout.count)
  cycle.stacks = { a: values, b: [] }
  cycle.plan = programMoves(values)
  cycle.index = 0
  cycle.sweepFrom = -Infinity
  placeAll(cycle, time, SHUFFLE_MOVE)
  light(cycle, values, time + SHUFFLE_MOVE)
  cycle.phase = 'shuffling'
  cycle.until = time + SHUFFLE_MOVE + SHUFFLE_PAUSE
}

function applyMove(cycle, time) {
  const command = cycle.plan[cycle.index]
  light(cycle, movedValues(cycle.stacks, command), time + BEAT)
  cycle.stacks = operate(cycle.stacks.a, cycle.stacks.b, command)
  cycle.index += 1
  placeAll(cycle, time, MOVE)
  cycle.until = time + BEAT
}

function finishSort(cycle, time) {
  cycle.phase = 'held'
  cycle.sweepFrom = time
  cycle.until = time + HOLD
}

function beginSorting(cycle, time) {
  cycle.phase = 'sorting'
  cycle.until = time
}

function sortStep(cycle, time) {
  if (cycle.index < cycle.plan.length) applyMove(cycle, time)
  else finishSort(cycle, time)
}

function runEvent(cycle, time) {
  if (cycle.phase === 'held') shuffle(cycle, time)
  else if (cycle.phase === 'shuffling') beginSorting(cycle, time)
  else sortStep(cycle, time)
}

export function advance(cycle, seconds) {
  const target = cycle.clock + seconds
  while (cycle.until <= target) {
    cycle.clock = cycle.until
    runEvent(cycle, cycle.until)
  }
  cycle.clock = target
}
