import { HALF, PITCH, SIZE } from '../../lab/engine/constants.js'
import { noise } from '../../lab/engine/grid.js'

function tileAt(col, row, scroll, origin) {
  const x = col * PITCH
  const y = row * PITCH - scroll
  return { x, y, distance: Math.hypot(x + HALF - origin.x, y + HALF - origin.y), grain: noise(col, row) - 0.5 }
}

export function gridTiles(rect, origin, height) {
  const scroll = window.scrollY
  const firstRow = Math.floor((Math.max(rect.top, 0) + scroll) / PITCH)
  const lastRow = Math.floor((Math.min(rect.bottom, height) + scroll) / PITCH)
  const firstCol = Math.floor(rect.left / PITCH)
  const lastCol = Math.floor(rect.right / PITCH)
  const tiles = []
  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) tiles.push(tileAt(col, row, scroll, origin))
  }
  return tiles
}

export function farthest(tiles) {
  return tiles.reduce((most, tile) => Math.max(most, tile.distance), 1)
}

export function bandPaths(count) {
  return Array.from({ length: count }, () => new Path2D())
}

export function addTile(path, tile, scale = 1, dx = 0, dy = 0) {
  const side = SIZE * scale
  if (side < 0.25) return
  path.rect(tile.x + HALF - side / 2 + dx, tile.y + HALF - side / 2 + dy, side, side)
}

export function addCell(path, tile) {
  path.rect(tile.x, tile.y, PITCH, PITCH)
}

export function fillBands(context, colours, paths) {
  paths.forEach((path, band) => {
    context.fillStyle = colours[band]
    context.fill(path)
  })
}
