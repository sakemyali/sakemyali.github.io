import { PITCH } from '../engine/constants.js'
import { cellHash } from './hash.js'

const TEXT_SELECTOR = 'h1, h2, h3, p, a, button, label'
const PADDING = 6
const FUZZ = 2.4 * PITCH
const DROP = 0.55

function textRects(element, top) {
  const rects = []
  for (const text of element.querySelectorAll(TEXT_SELECTOR)) {
    const rect = text.getBoundingClientRect()
    if (rect.width && rect.height) rects.push({ left: rect.left - PADDING, top: rect.top + top - PADDING, right: rect.right + PADDING, bottom: rect.bottom + top + PADDING })
  }
  return rects
}

function distanceTo(rect, x, y) {
  const dx = Math.max(rect.left - x, 0, x - rect.right)
  const dy = Math.max(rect.top - y, 0, y - rect.bottom)
  return Math.hypot(dx, dy)
}

function nearestText(rects, x, y) {
  let nearest = Infinity
  for (const rect of rects) nearest = Math.min(nearest, distanceTo(rect, x, y))
  return nearest
}

function isOpen(rects, col, row) {
  const distance = nearestText(rects, col * PITCH, row * PITCH)
  const far = nearestText(rects, (col + 1) * PITCH, (row + 1) * PITCH)
  const gap = Math.min(distance, far)
  if (gap === 0) return false
  return gap > FUZZ || cellHash(col, row) >= DROP
}

export function openMask(element, area, top) {
  const rects = textRects(element, top)
  const mask = new Uint8Array(area.cols * area.rows)
  for (let row = 0; row < area.rows; row++) {
    for (let col = 0; col < area.cols; col++) mask[row * area.cols + col] = isOpen(rects, area.firstCol + col, area.firstRow + row) ? 1 : 0
  }
  return mask
}
