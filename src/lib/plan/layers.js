import { blockList } from './blocks.js'
import { emit, planState } from './store.js'

export function beginRun() {
  planState.built = new Set()
  clearTimeout(planState.layersTimer)
  emit()
}

export function markBuilt(ids) {
  let changed = false
  for (const id of ids) {
    if (planState.built.has(id)) continue
    planState.built.add(id)
    changed = true
  }
  if (changed) emit()
}

function applyLayers(on) {
  if (planState.layers === on) return
  planState.layers = on
  emit()
}

export function showLayers(on, after = 0) {
  clearTimeout(planState.layersTimer)
  if (after) planState.layersTimer = setTimeout(() => applyLayers(on), after)
  else applyLayers(on)
}

export function layersShown() {
  return planState.layers
}

export function layerList() {
  const seen = new Set()
  const layers = []
  for (const block of blockList()) {
    if (seen.has(block.name)) continue
    seen.add(block.name)
    layers.push({ id: block.id, name: block.name, built: planState.built.has(block.id) })
  }
  return layers
}
