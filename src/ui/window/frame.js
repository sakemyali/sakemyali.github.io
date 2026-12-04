import { colours } from '../../lib/pixel.js'
import { PAGE } from './scene.js'

const ANCHOR = 7

function reachOf(origin, radius, along, across) {
  const gap = Math.abs(across - origin.across)
  if (radius < gap) return null
  const half = Math.sqrt(radius * radius - gap * gap)
  return [Math.max(along[0], origin.along - half), Math.min(along[1], origin.along + half)]
}

function rowLine(context, rect, origin, radius, y) {
  const span = reachOf({ along: origin.x, across: origin.y }, radius, [rect.left, rect.right], y)
  if (span && span[1] > span[0]) context.fillRect(span[0], y, span[1] - span[0], 1)
}

function columnLine(context, rect, origin, radius, x) {
  const span = reachOf({ along: origin.y, across: origin.x }, radius, [rect.top, rect.bottom], x)
  if (span && span[1] > span[0]) context.fillRect(x, span[0], 1, span[1] - span[0])
}

function anchor(context, x, y) {
  context.fillStyle = PAGE
  context.fillRect(x - 4, y - 4, ANCHOR, ANCHOR)
  context.strokeStyle = colours.accent
  context.lineWidth = 1
  context.strokeRect(x - 3.5, y - 3.5, ANCHOR - 1, ANCHOR - 1)
}

export function paintFrame(context, rect, origin, radius) {
  if (radius <= 0) return
  context.fillStyle = colours.ink
  rowLine(context, rect, origin, radius, rect.top)
  rowLine(context, rect, origin, radius, rect.bottom - 1)
  columnLine(context, rect, origin, radius, rect.left)
  columnLine(context, rect, origin, radius, rect.right - 1)
  for (const x of [rect.left, rect.right]) {
    for (const y of [rect.top, rect.bottom]) if (Math.hypot(x - origin.x, y - origin.y) <= radius) anchor(context, x, y)
  }
}
