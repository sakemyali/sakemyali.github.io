import { markWaiting } from './build.js'
import { emit, planState } from './store.js'

export function register(id, el, name, carry = false) {
  planState.blocks.set(id, { id, el, name, carry })
  if (!carry && el) markWaiting(el)
  emit()
}

export function unregister(id) {
  if (!planState.blocks.delete(id)) return
  planState.hovered = planState.hovered.filter((hoveredId) => hoveredId !== id)
  planState.leaving.delete(id)
  planState.built.delete(id)
  emit()
}

function isMounted(block) {
  return block && block.el && block.el.isConnected
}

function byDocument(first, second) {
  return first.el.compareDocumentPosition(second.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
}

export function blockById(id) {
  const block = planState.blocks.get(id)
  return isMounted(block) ? block : null
}

export function blockList() {
  return [...planState.blocks.values()].filter(isMounted).sort(byDocument)
}
