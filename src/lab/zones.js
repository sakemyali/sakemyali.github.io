import { flood } from './zones/flood.js'
import { orderBook } from './zones/orderBook.js'
import { pathBurst } from './zones/pathBurst.js'
import { pipes } from './zones/pipes.js'
import { pulses } from './zones/pulses.js'
import { typing } from './zones/typing.js'

const ZONE_PROFILES = new Map([
  ['hero', pathBurst],
  ['project-options-pricing', pathBurst],
  ['work', orderBook],
  ['experience', pulses],
  ['project-japonette', typing],
  ['project-minishell', pipes],
])

export function profileForZone(zone) {
  return ZONE_PROFILES.get(zone) || flood
}
