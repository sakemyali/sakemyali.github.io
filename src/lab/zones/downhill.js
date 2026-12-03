import { PITCH } from '../engine/constants.js'
import { createHeap, popHeap, pushHeap } from './heap.js'
import { cellEntry, playSchedule } from './schedule.js'

const STEP_TIME = 0.022
const STEEPNESS = 60
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

function terrainHeight(col, row) {
  return 0.5 + 0.25 * Math.sin(col * 0.11 + row * 0.05) + 0.25 * Math.sin(row * 0.13 - col * 0.07)
}

function stepCost(from, to) {
  return STEP_TIME * Math.exp(STEEPNESS * (to - from))
}

function relaxNeighbours(flow, heap, index) {
  const { grid, arrival, height } = flow
  const col = index % grid.cols
  const row = Math.floor(index / grid.cols)
  for (const [stepCol, stepRow] of NEIGHBOURS) {
    const nextCol = col + stepCol
    const nextRow = row + stepRow
    if (nextCol < 0 || nextCol >= grid.cols || nextRow < 0 || nextRow >= grid.rows) continue
    const next = nextRow * grid.cols + nextCol
    const time = arrival[index] + stepCost(height[index], height[next])
    if (time >= arrival[next] || time > flow.budget) continue
    arrival[next] = time
    pushHeap(heap, time, next)
  }
}

function heightsFor(grid) {
  const height = new Float32Array(grid.cols * grid.rows)
  for (let index = 0; index < height.length; index++) height[index] = terrainHeight(index % grid.cols, grid.base + Math.floor(index / grid.cols))
  return height
}

function runDownhill(flow, start) {
  const heap = createHeap()
  flow.arrival[start] = 0
  pushHeap(heap, 0, start)
  while (heap.keys.length > 0) {
    const time = heap.keys[0]
    const index = popHeap(heap)
    if (time <= flow.arrival[index]) relaxNeighbours(flow, heap, index)
  }
}

function entriesFor(flow, charge) {
  const { grid, arrival, height } = flow
  const entries = []
  for (let index = 0; index < arrival.length; index++) {
    if (arrival[index] === Infinity) continue
    entries.push(cellEntry(index % grid.cols, grid.base + Math.floor(index / grid.cols), arrival[index], 0.45 + 0.5 * (1 - height[index]), charge))
  }
  return entries
}

function fire(grid, x, y, charge) {
  const col = Math.floor(x / PITCH)
  const row = Math.floor(y / PITCH) - grid.base
  if (col < 0 || col >= grid.cols || row < 0 || row >= grid.rows) return
  const flow = { grid, height: heightsFor(grid), arrival: new Float64Array(grid.cols * grid.rows).fill(Infinity), budget: 0.5 + 1.3 * charge }
  runDownhill(flow, row * grid.cols + col)
  playSchedule(grid, entriesFor(flow, charge))
}

export const downhill = {
  key: '7',
  name: 'Downhill',
  line: 'The heat runs downhill over a smooth hidden terrain, quick down the slopes and slow up them, and pools in the low ground.',
  colour: 'depth, hottest in the low ground',
  fire,
}
