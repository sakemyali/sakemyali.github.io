import { experience } from '../../../data/index.js'

const YEAR = 2026
const MONTHS = 12
const RUN_RAMP = 0.6
export const GATHER_MONTHS = 1.2
const NOISE_REACH = 1.8

function partStart(part) {
  if (part.year < YEAR) return 0
  if (part.year > YEAR) return MONTHS
  return part.from - 1
}

function partEnd(part) {
  if (part.year > YEAR || part.to === null) return MONTHS
  if (part.year < YEAR) return 0
  return part.to
}

function joinTouching(spans, span) {
  const last = spans.at(-1)
  if (last && span.start <= last.end) last.end = Math.max(last.end, span.end)
  else spans.push(span)
  return spans
}

function partsIn2026(months) {
  return months
    .map((part) => ({ start: partStart(part), end: partEnd(part) }))
    .filter((span) => span.end > span.start)
    .sort((first, second) => first.start - second.start)
    .reduce(joinTouching, [])
}

export function readRoles() {
  return experience.map((role, index) => ({ index, parts: partsIn2026(role.months) }))
}

export function hasStrand(role) {
  return role.parts.length > 0
}

export function firstStart(role) {
  return role.parts[0].start
}

export function monthAt(position) {
  return position * MONTHS
}

function ramp(value) {
  return Math.max(0, Math.min(1, value))
}

function partWeight(part, month) {
  const rising = ramp((month - part.start) / RUN_RAMP + 0.5)
  if (part.end >= MONTHS) return rising
  return Math.min(rising, ramp((part.end - month) / RUN_RAMP + 0.5))
}

function distanceToPart(part, month) {
  if (month < part.start) return part.start - month
  if (month > part.end) return month - part.end
  return 0
}

function partChaos(part, month) {
  return ramp(distanceToPart(part, month) / GATHER_MONTHS)
}

function partPresence(part, month) {
  return Math.max(1 - partChaos(part, month), 0.2 * Math.exp(-distanceToPart(part, month) / NOISE_REACH))
}

export function runningWeight(role, month) {
  let highest = -Infinity
  for (const part of role.parts) highest = Math.max(highest, partWeight(part, month))
  return highest
}

export function chaos(role, month) {
  let lowest = Infinity
  for (const part of role.parts) lowest = Math.min(lowest, partChaos(part, month))
  return lowest
}

export function presence(role, month) {
  let highest = -Infinity
  for (const part of role.parts) highest = Math.max(highest, partPresence(part, month))
  return highest
}
