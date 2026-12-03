import { experience } from '../../../data/index.js'

const YEAR = 2026
const MONTHS = 12
const RUN_RAMP = 0.6
const GATHER_MONTHS = 1.2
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

function spanIn2026(months) {
  return { start: Math.min(...months.map(partStart)), end: Math.max(...months.map(partEnd)) }
}

export function readRoles() {
  return experience.map((role, index) => ({ index, ...spanIn2026(role.months) }))
}

export function hasStrand(role) {
  return role.end > role.start
}

export function monthAt(position) {
  return position * MONTHS
}

function ramp(value) {
  return Math.max(0, Math.min(1, value))
}

export function runningWeight(role, month) {
  const rising = ramp((month - role.start) / RUN_RAMP + 0.5)
  if (role.end >= MONTHS) return rising
  return Math.min(rising, ramp((role.end - month) / RUN_RAMP + 0.5))
}

export function chaos(role, month) {
  if (month < role.start) return ramp((role.start - month) / GATHER_MONTHS)
  if (month > role.end) return ramp((month - role.end) / GATHER_MONTHS)
  return 0
}

function distanceToSpan(role, month) {
  if (month < role.start) return role.start - month
  if (month > role.end) return month - role.end
  return 0
}

export function presence(role, month) {
  return Math.max(1 - chaos(role, month), 0.2 * Math.exp(-distanceToSpan(role, month) / NOISE_REACH))
}
