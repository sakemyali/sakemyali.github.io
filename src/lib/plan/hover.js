import { emit, planState } from './store.js'

const LEAVE = 160

function topHovered() {
  return planState.hovered[planState.hovered.length - 1]
}

function withoutId(id) {
  return planState.hovered.filter((hoveredId) => hoveredId !== id)
}

function finishLeaving(id, at) {
  if (planState.leaving.get(id) !== at) return
  planState.leaving.delete(id)
  emit()
}

function release(id) {
  const at = performance.now()
  planState.leaving.set(id, at)
  setTimeout(() => finishLeaving(id, at), LEAVE)
}

export function hoverIn(id) {
  const before = topHovered()
  planState.hovered = [...withoutId(id), id]
  planState.leaving.delete(id)
  if (before && before !== id) release(before)
  emit()
}

export function hoverOut(id) {
  if (!planState.hovered.includes(id)) return
  const before = topHovered()
  planState.hovered = withoutId(id)
  if (before === id) release(id)
  const after = topHovered()
  if (after) planState.leaving.delete(after)
  emit()
}

export function frameList() {
  const top = topHovered()
  const frames = []
  planState.leaving.forEach((_, id) => {
    const block = planState.blocks.get(id)
    if (block && block.el && id !== top) frames.push({ id, el: block.el, name: block.name, state: 'leave' })
  })
  const hovered = planState.blocks.get(top)
  if (hovered && hovered.el) frames.push({ id: hovered.id, el: hovered.el, name: hovered.name, state: 'hover' })
  return frames
}
