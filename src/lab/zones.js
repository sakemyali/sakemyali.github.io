import { chain } from './zones/chain.js'
import { downhill } from './zones/downhill.js'
import { flood } from './zones/flood.js'
import { orderBook } from './zones/orderBook.js'
import { pathBurst } from './zones/pathBurst.js'
import { pipes } from './zones/pipes.js'
import { pulses } from './zones/pulses.js'
import { shells } from './zones/shells.js'
import { typing } from './zones/typing.js'

const ZONE_PROFILES = new Map([
  ['hero', pathBurst],
  ['project-options-pricing', pathBurst],
  ['work', orderBook],
  ['experience', pulses],
  ['project-layered-security-bench', shells],
  ['project-fyp', chain],
  ['project-ichack26', downhill],
  ['project-japonette', typing],
  ['project-minishell', pipes],
])

export const PROFILES = [pathBurst, flood, orderBook, pulses, shells, chain, downhill, typing, pipes]

export function profileForZone(zone) {
  return ZONE_PROFILES.get(zone) || flood
}
