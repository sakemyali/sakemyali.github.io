import { HEAT_FIELDS } from '../../engine/constants.js'
import { createGrid } from '../../engine/grid.js'
import { explodeAt } from '../../engine/press.js'
import { stepTiles } from '../../engine/step.js'

const FADE_AFTER = 0.7
const SHARED = ['cols', 'rows', 'base', 'tileCount', 'width', 'height', 'view', 'rx', 'ry']

function layerOver(grid) {
  const layer = createGrid(grid.reduced)
  for (const key of SHARED) layer[key] = grid[key]
  for (const field of HEAT_FIELDS) layer[field] = new Float32Array(grid.tileCount)
  return layer
}

export function startBlast(engine, point, zone, charge, room) {
  const layer = layerOver(engine.grid)
  explodeAt({ grid: layer }, point, zone, charge)
  layer.shake = Math.max(0, Math.min(layer.shake, room))
  engine.idleHeat = layer.heat
  return { layer, age: 0, fading: false, shake: layer.shake }
}

function fade(layer) {
  layer.effects = []
  layer.burn.fill(0)
}

export function stepBlast(engine, blast, dt) {
  blast.age += dt
  if (blast.age >= FADE_AFTER && !blast.fading) {
    fade(blast.layer)
    blast.fading = true
  }
  stepTiles(blast.layer, dt)
  engine.grid.shake = Math.max(engine.grid.shake, blast.layer.shake)
}

export function endBlast(engine, blast) {
  if (engine.grid.shake <= blast.shake) engine.grid.shake = 0
  if (engine.idleHeat === blast.layer.heat) engine.idleHeat = null
}
