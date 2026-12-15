import { colours, fillCell } from '../../lib/pixel.js'
import { aimRay, makeCamera, project } from './camera.js'
import { brightness, createHit, createRay } from './trace.js'

export const LEVELS = [colours.dark, colours.mid, colours.pale, colours.faint]
const STEPS = [0.15, 0.38, 0.62]

const ray = createRay()
const hit = createHit()
const probe = createRay()
const block = createHit()

export function traceGrid(scene, camera, grid, tones, ids) {
  const { cols, rows, cell } = grid
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      aimRay(camera, (col + 0.5) * cell, (row + 0.5) * cell, ray)
      tones[row * cols + col] = brightness(scene, ray, hit, probe, block)
      ids[row * cols + col] = hit.index
    }
  }
  return tones
}

export function levelAt(tone) {
  let level = 0
  while (level < STEPS.length && tone >= STEPS[level]) level += 1
  return level
}

function differs(ids, grid, id, col, row) {
  return col >= 0 && row >= 0 && col < grid.cols && row < grid.rows && ids[row * grid.cols + col] !== id
}

export function isOutline(ids, grid, objects, col, row) {
  const id = ids[row * grid.cols + col]
  if (id < 0 || objects[id].kind === 'plane') return false
  return differs(ids, grid, id, col - 1, row) || differs(ids, grid, id, col + 1, row) || differs(ids, grid, id, col, row - 1) || differs(ids, grid, id, col, row + 1)
}

function paintTones(context, grid, cache, objects) {
  const { cols, rows, cell } = grid
  const { tones, ids } = cache
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const tone = tones[row * cols + col]
      if (tone < 0) continue
      fillCell(context, col, row, cell, isOutline(ids, grid, objects, col, row) ? colours.ink : LEVELS[levelAt(tone)])
    }
  }
}

function paintLight(context, camera, grid, light) {
  const spot = project(camera, light)
  fillCell(context, Math.floor(spot.x / grid.cell), Math.floor(spot.y / grid.cell), grid.cell, colours.accent)
}

export function drawScene(context, frame, scene, cache) {
  const { width, height } = frame
  context.clearRect(0, 0, width, height)
  if (!width || !height) return
  const grid = { cell: cache.cell, cols: Math.ceil(width / cache.cell), rows: Math.ceil(height / cache.cell) }
  const { light } = scene
  const key = `${cache.cell}:${width}:${height}:${light.x}:${light.y}`
  const camera = makeCamera(width, height)
  if (cache.key !== key) {
    if (!cache.tones || cache.tones.length < grid.cols * grid.rows) {
      cache.tones = new Float32Array(grid.cols * grid.rows)
      cache.ids = new Int8Array(grid.cols * grid.rows)
    }
    traceGrid(scene, camera, grid, cache.tones, cache.ids)
    cache.key = key
  }
  paintTones(context, grid, cache, scene.objects)
  paintLight(context, camera, grid, light)
}
