import { PITCH } from '../engine/constants.js'
import { cellEntry, HOT, playSchedule } from './schedule.js'

const CHAR_TIME = 0.016
const RETURN_TIME = 0.09
const LINE_GAP = 2

function wordLength() {
  return 2 + Math.floor(Math.random() * 6)
}

function typeLine(entries, line) {
  let left = wordLength()
  for (let offset = 0; offset < line.length; offset++) {
    if (left === 0) {
      left = wordLength()
      continue
    }
    entries.push(cellEntry(line.col + offset, line.row, line.at + offset * CHAR_TIME, HOT, line.charge))
    left--
  }
}

function lineLength(width) {
  return Math.round(width * (0.45 + 0.55 * Math.random()))
}

function fire(grid, x, y, charge) {
  const entries = []
  const col = Math.floor(x / PITCH)
  const row = Math.floor(y / PITCH)
  const lines = 3 + Math.round(6 * charge)
  const width = 18 + Math.round(34 * charge)
  let at = 0
  for (let line = 0; line < lines; line++) {
    const below = lineLength(width)
    const above = line > 0 ? lineLength(width) : 0
    typeLine(entries, { col, row: row + line * LINE_GAP, at, length: below, charge })
    typeLine(entries, { col, row: row - line * LINE_GAP, at, length: above, charge })
    at += Math.max(below, above) * CHAR_TIME + RETURN_TIME
  }
  playSchedule(grid, entries)
}

export const typing = {
  key: '8',
  name: 'Typing',
  line: 'Lines are typed left to right, word by word, then a carriage return and the next line, row after row away from the press.',
  colour: 'one hot band, brightest at the cursor',
  fire,
}
