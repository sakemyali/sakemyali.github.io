import { escape } from './zones/escape.js'
import { flood } from './zones/flood.js'
import { light } from './zones/light.js'
import { orderBook } from './zones/orderBook.js'
import { paper } from './zones/paper.js'
import { monteCarlo, pathBurst } from './zones/pathBurst.js'
import { pipes } from './zones/pipes.js'
import { pulses } from './zones/pulses.js'
import { steps } from './zones/steps.js'
import { strip } from './zones/strip.js'
import { typing } from './zones/typing.js'

const ZONE_RULES = new Map([
  ['hero', pathBurst],
  ['project-options-pricing', monteCarlo],
  ['work', orderBook],
  ['experience', pulses],
  ['education', steps],
  ['writing', paper],
  ['article', paper],
  ['topbar', strip],
  ['project-japonette', typing],
  ['project-minishell', pipes],
  ['project-minirt', light],
  ['project-fract-ol', escape],
])

export function ruleForZone(zone) {
  return ZONE_RULES.get(zone) || flood
}
