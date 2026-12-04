import { colours } from '../../lib/pixel.js'
import { HALF, PITCH, SIZE, SURFACE } from '../../lab/engine/constants.js'
import { noise } from '../../lab/engine/grid.js'

const WASH = 0.62
const TONES = [0.16, 0.22, 0.28, 0.34]
const SEAM = 0.09
const RING = 4 * PITCH
const GRAIN = 0.8

function outside(rect, x, y) {
  const dx = Math.max(rect.left - x, x - rect.right, 0)
  const dy = Math.max(rect.top - y, y - rect.bottom, 0)
  return Math.hypot(dx, dy)
}

function toneAt(rect, col, row, scroll) {
  const x = col * PITCH + HALF
  const y = row * PITCH - scroll + HALF
  const step = outside(rect, x, y) / RING + (noise(col, row) - 0.5) * GRAIN
  return Math.max(0, Math.min(TONES.length - 1, Math.floor(step)))
}

function tilePaths(scene, rect) {
  const scroll = window.scrollY
  const paths = TONES.map(() => new Path2D())
  const firstRow = Math.floor(scroll / PITCH)
  const lastRow = Math.floor((scene.height + scroll) / PITCH)
  const lastCol = Math.floor(scene.width / PITCH)
  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = 0; col <= lastCol; col++) paths[toneAt(rect, col, row, scroll)].rect(col * PITCH, row * PITCH - scroll, SIZE, SIZE)
  }
  return paths
}

export function paintVeil(scene, rect) {
  const context = scene.veil.getContext('2d')
  context.setTransform(scene.ratio, 0, 0, scene.ratio, 0, 0)
  context.clearRect(0, 0, scene.width, scene.height)
  context.fillStyle = SURFACE
  context.globalAlpha = WASH
  context.fillRect(0, 0, scene.width, scene.height)
  context.fillStyle = colours.ink
  context.globalAlpha = SEAM
  context.fillRect(0, 0, scene.width, scene.height)
  tilePaths(scene, rect).forEach((path, tone) => {
    context.globalAlpha = TONES[tone] - SEAM
    context.fill(path)
  })
  context.globalAlpha = 1
}
