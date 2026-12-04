import { advance, createCycle, shuffle } from './cycle.js'
import { createKnock, disarm, isKnocked, sense } from './knock.js'
import { createLayout } from './layout.js'
import { createLevels, levelAt, paintCycle } from './paint.js'

function createState(cols, rows) {
  return {
    cycle: createCycle(createLayout(cols, rows)),
    knock: createKnock(cols, rows),
    levels: createLevels(cols, rows),
  }
}

function knockIfStruck(state, heatAt) {
  const { cycle, knock } = state
  sense(knock, heatAt, cycle.clock)
  if (!isKnocked(knock, cycle.clock)) return
  disarm(knock)
  shuffle(cycle, cycle.clock)
}

function stepStackSort(state, seconds, heatAt) {
  if (seconds <= 0) return
  advance(state.cycle, seconds)
  knockIfStruck(state, heatAt)
  paintCycle(state.levels, state.cycle)
}

export function createStackSort(cols, rows) {
  const state = createState(cols, rows)
  paintCycle(state.levels, state.cycle)
  return {
    step: (seconds, heatAt) => stepStackSort(state, seconds, heatAt),
    level: (col, row) => levelAt(state.levels, col, row),
  }
}
