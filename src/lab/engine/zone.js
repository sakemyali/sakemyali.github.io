import { ZONE_ATTRIBUTE, ZONE_SELECTOR } from './constants.js'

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
