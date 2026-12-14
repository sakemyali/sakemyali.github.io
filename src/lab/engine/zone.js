import { ZONE_ATTRIBUTE, ZONE_SELECTOR } from './constants.js'
import { scrollTop } from './grid.js'

const OWN_BOX_ONLY = new Set(['topbar'])

function zoneAbove(clientY) {
  let found = null
  for (const zone of document.querySelectorAll(ZONE_SELECTOR)) if (zone.getBoundingClientRect().top <= clientY) found = zone
  return found
}

export function zoneAt(target, clientY) {
  const own = target instanceof Element ? target.closest(ZONE_SELECTOR) : null
  const zone = own || zoneAbove(clientY)
  return zone ? zone.getAttribute(ZONE_ATTRIBUTE) : null
}

export function zoneRects() {
  const top = scrollTop()
  const rects = []
  for (const element of document.querySelectorAll(ZONE_SELECTOR)) {
    const rect = element.getBoundingClientRect()
    if (rect.height > 0) rects.push({ name: element.getAttribute(ZONE_ATTRIBUTE), top: rect.top + top, bottom: rect.bottom + top })
  }
  return rects
}

export function zoneOfY(rects, y) {
  let inside = null
  let above = null
  let below = null
  for (const rect of rects) {
    if (rect.top <= y && y < rect.bottom) {
      if (!inside || rect.bottom - rect.top < inside.bottom - inside.top) inside = rect
    } else if (!OWN_BOX_ONLY.has(rect.name)) {
      if (rect.bottom <= y && (!above || rect.bottom > above.bottom)) above = rect
      if (rect.top > y && (!below || rect.top < below.top)) below = rect
    }
  }
  if (inside) return inside.name
  if (above && below) return y - above.bottom <= below.top - y ? above.name : below.name
  const nearest = above || below
  return nearest ? nearest.name : null
}
