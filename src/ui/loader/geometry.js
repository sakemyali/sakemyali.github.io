export function rectOf(el) {
  const rect = el.getBoundingClientRect()
  if (el.tagName !== 'HR') return rect
  const width = el.offsetWidth
  return { left: rect.left, top: rect.top, right: rect.left + width, bottom: rect.bottom, width, height: rect.height }
}

export function areaOf(el) {
  const rect = rectOf(el)
  return rect.width * rect.height
}

export function isOnScreen(rect, width, height) {
  return rect.width >= 2 && rect.height >= 2 && Math.min(rect.bottom, height) - Math.max(rect.top, 0) >= 8 && rect.right > 0 && rect.left < width
}

export function isNear(rect, height, pad = 60) {
  return rect.bottom > -pad && rect.top < height + pad
}

export function isVisible(el, minHeight, width, height) {
  const rect = rectOf(el)
  return rect.width > 0 && Math.min(rect.bottom, height) - Math.max(rect.top, 0) >= minHeight && rect.right > 0 && rect.left < width
}

export function isSized(el) {
  const rect = rectOf(el)
  const minHeight = el.tagName === 'HR' ? 0.5 : 2
  return rect.width >= 2 && rect.height >= minHeight
}

export function byDocument(first, second) {
  return first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
}

export function anchorOn(el, fx, fy, dx = 0, dy = 0) {
  const rect = rectOf(el)
  const doc = { x: rect.left + rect.width * fx + dx + window.scrollX, y: rect.top + rect.height * fy + dy + window.scrollY }
  return { doc, live: () => liveAnchor(el, doc, fx, fy, dx, dy) }
}

function liveAnchor(el, doc, fx, fy, dx, dy) {
  if (!el.isConnected) return { x: doc.x - window.scrollX, y: doc.y - window.scrollY }
  const rect = rectOf(el)
  return { x: rect.left + rect.width * fx + dx, y: rect.top + rect.height * fy + dy }
}

export function fixedPoint(x, y) {
  return { doc: { x: x + window.scrollX, y: y + window.scrollY }, live: () => ({ x, y }) }
}

export function notchCorners(rect, step) {
  const { left, top, right, bottom } = rect
  const s = step
  return [
    [left + 2 * s, top], [right - 2 * s, top], [right - 2 * s, top + s], [right - s, top + s], [right - s, top + 2 * s], [right, top + 2 * s],
    [right, bottom - 2 * s], [right - s, bottom - 2 * s], [right - s, bottom - s], [right - 2 * s, bottom - s], [right - 2 * s, bottom], [left + 2 * s, bottom],
    [left + 2 * s, bottom - s], [left + s, bottom - s], [left + s, bottom - 2 * s], [left, bottom - 2 * s], [left, top + 2 * s], [left + s, top + 2 * s],
    [left + s, top + s], [left + 2 * s, top + s],
  ]
}

export function notchStep(element) {
  if (!element.classList.contains('notch')) return 0
  return parseFloat(getComputedStyle(element).getPropertyValue('--s')) || 0
}
