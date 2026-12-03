import { PITCH } from '../engine/constants.js'
import { cellEntry, HOT, playSchedule } from './schedule.js'

const CELL_TIME = 0.014
const JUNCTION_LEVEL = 0.9
const FORK_CHANCE = 0.35
const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]

function turned(direction) {
  return (direction + (Math.random() < 0.5 ? 1 : 3)) % 4
}

function runPipe(flow, pipe) {
  const [stepCol, stepRow] = DIRECTIONS[pipe.direction]
  const run = 4 + Math.floor(Math.random() * 9)
  let { col, row, at } = pipe
  for (let step = 0; step < run && flow.budget > 0; step++) {
    col += stepCol
    row += stepRow
    at += CELL_TIME
    flow.entries.push(cellEntry(col, row, at, HOT, flow.charge))
    flow.budget--
  }
  flow.entries.push(cellEntry(col, row, at, JUNCTION_LEVEL, flow.charge))
  const next = turned(pipe.direction)
  flow.queue.push({ col, row, at, direction: next })
  if (Math.random() < FORK_CHANCE) flow.queue.push({ col, row, at, direction: (next + 2) % 4 })
}

function fire(grid, x, y, charge) {
  const col = Math.floor(x / PITCH)
  const row = Math.floor(y / PITCH)
  const flow = { entries: [], charge, budget: 90 + Math.round(360 * charge), queue: DIRECTIONS.map((_, direction) => ({ col, row, at: 0, direction })) }
  while (flow.budget > 0 && flow.queue.length > 0) runPipe(flow, flow.queue.shift())
  playSchedule(grid, flow.entries)
}

export const pipes = {
  key: '9',
  name: 'Pipes',
  line: 'Heat runs through right-angled pipes from the press: straight runs that turn or fork at each junction, like output passed down a shell pipeline.',
  colour: 'one hot band, junctions brighter',
  fire,
}
