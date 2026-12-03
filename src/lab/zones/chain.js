import { PITCH } from '../engine/constants.js'
import { cellEntry, playSchedule } from './schedule.js'

const SPACING = 5
const BLOCK_HALF = 1
const LINK_TIME = 0.1
const BLOCK_LEVEL = 0.8
const LINK_LEVEL = 0.45

function blockCentre(start, angle, link) {
  return { col: Math.round(start.col + Math.cos(angle) * link * SPACING), row: Math.round(start.row + Math.sin(angle) * link * SPACING) }
}

function addBlock(entries, centre, at, charge) {
  for (let row = centre.row - BLOCK_HALF; row <= centre.row + BLOCK_HALF; row++) {
    for (let col = centre.col - BLOCK_HALF; col <= centre.col + BLOCK_HALF; col++) entries.push(cellEntry(col, row, at, BLOCK_LEVEL, charge))
  }
}

function addLink(entries, from, to, at, charge) {
  const steps = Math.max(Math.abs(to.col - from.col), Math.abs(to.row - from.row))
  for (let step = 1; step < steps; step++) {
    const col = Math.round(from.col + ((to.col - from.col) * step) / steps)
    const row = Math.round(from.row + ((to.row - from.row) * step) / steps)
    entries.push(cellEntry(col, row, at, LINK_LEVEL, charge))
  }
}

function addRay(entries, start, angle, links, charge) {
  let previous = start
  addBlock(entries, start, 0, charge)
  for (let link = 1; link <= links; link++) {
    const centre = blockCentre(start, angle, link)
    addLink(entries, previous, centre, (link - 0.5) * LINK_TIME, charge)
    addBlock(entries, centre, link * LINK_TIME, charge)
    previous = centre
  }
}

function fire(grid, x, y, charge) {
  const entries = []
  const start = { col: Math.floor(x / PITCH), row: Math.floor(y / PITCH) }
  const rays = 5 + Math.round(3 * charge)
  const links = 4 + Math.round(8 * charge)
  const turn = Math.random() * Math.PI * 2
  for (let ray = 0; ray < rays; ray++) addRay(entries, start, turn + (ray / rays) * Math.PI * 2, links, charge)
  playSchedule(grid, entries)
}

export const chain = {
  key: '6',
  name: 'Chain reaction',
  line: 'Blocks of cells light one after another in lines outward from the press, each one lit by the block before it, like links of a hash chain.',
  colour: 'blocks hot, links between them cooler',
  fire,
}
