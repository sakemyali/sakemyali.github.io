import { PITCH, UNIT } from '../engine/constants.js'
import { paintTile } from './paint.js'

function blockAround(grid, x, y, power) {
  const width = Math.min(grid.cols, Math.round(((10 + 20 * power) * UNIT) / PITCH))
  const height = Math.min(grid.rows, Math.round(((6 + 8 * power) * UNIT) / PITCH))
  const firstCol = Math.max(0, Math.min(grid.cols - width, Math.round(x / PITCH - width / 2)))
  const firstRow = Math.max(grid.base, Math.min(grid.base + grid.rows - height, Math.round(y / PITCH - height / 2)))
  const slots = []
  for (let row = 0; row < height; row++) for (let col = 0; col < width; col++) slots.push(grid.at(firstCol + col, firstRow + row))
  return slots
}

function shuffled(count) {
  const sequence = Array.from({ length: count }, (_, index) => index)
  for (let k = count - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1))
    const swap = sequence[k]
    sequence[k] = sequence[j]
    sequence[j] = swap
  }
  return sequence
}

function radixPass(sequence, bit) {
  const zeros = sequence.filter((rank) => ((rank >> bit) & 1) === 0)
  const ones = sequence.filter((rank) => ((rank >> bit) & 1) === 1)
  return [...zeros, ...ones]
}

function placeTiles(grid, sorting) {
  const { slots, sequence, id } = sorting
  for (let slot = 0; slot < slots.length; slot++) {
    const i = slots[sequence[slot]]
    if (grid.tag[i] !== id) continue
    grid.tx[i] = grid.rx[slots[slot]] - grid.rx[i]
    grid.ty[i] = grid.ry[slots[slot]] - grid.ry[i]
    grid.tint[i] = 1
  }
}

function scatterTile(grid, i, id, hue, power) {
  grid.take(i, id)
  grid.spring[i] = 18
  paintTile(grid, i, hue)
  const angle = Math.random() * Math.PI * 2
  const speed = 200 + 500 * power * Math.random()
  grid.vx[i] += Math.cos(angle) * speed
  grid.vy[i] += Math.sin(angle) * speed
}

function stepSort(sorting, grid, dt) {
  sorting.time += dt
  if (sorting.time < sorting.next) return true
  sorting.sequence = radixPass(sorting.sequence, sorting.pass)
  placeTiles(grid, sorting)
  sorting.pass++
  sorting.next += 0.42
  return sorting.pass < sorting.bits
}

function fire(grid, x, y, power) {
  const id = grid.next()
  const slots = blockAround(grid, x, y, power)
  const count = slots.length
  if (count < 2) return
  const sorting = { id, slots, sequence: shuffled(count), bits: Math.ceil(Math.log2(count)), pass: 0, time: 0, next: 0.55 }
  slots.forEach((i, rank) => scatterTile(grid, i, id, rank / (count - 1), power))
  placeTiles(grid, sorting)
  grid.effects.push({ step: (current, dt) => stepSort(sorting, current, dt) })
}

function still(grid, x, y, power) {
  const slots = blockAround(grid, x, y, power)
  const sequence = shuffled(slots.length)
  slots.forEach((i, slot) => paintTile(grid, i, sequence[slot] / Math.max(1, slots.length - 1)))
}

export const sort = {
  key: '4',
  name: 'Scramble and sort',
  line: 'The blast shuffles a block of cells; they then sort themselves home in radix passes, as push_swap does, each pass splitting the stack on one bit of every cell’s rank.',
  colour: 'rank in the sorted order',
  fire,
  still,
}
