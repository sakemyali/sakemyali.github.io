import { GATHER_MONTHS, firstStart } from './timeline.js'

const GREYS = [3, 2, 1]

function partsMeet(part, other) {
  return part.start - GATHER_MONTHS < other.end + GATHER_MONTHS && other.start - GATHER_MONTHS < part.end + GATHER_MONTHS
}

function runTogether(role, other) {
  return role.parts.some((part) => other.parts.some((otherPart) => partsMeet(part, otherPart)))
}

function leastUsed(tones) {
  return GREYS.reduce((best, grey) => (tones.filter((tone) => tone === grey).length < tones.filter((tone) => tone === best).length ? grey : best))
}

function pickTone(role, placed) {
  const taken = placed.filter((other) => runTogether(role, other)).map((other) => other.tone)
  return GREYS.find((grey) => !taken.includes(grey)) ?? leastUsed(taken)
}

export function withTones(roles) {
  const placed = []
  for (const role of [...roles].sort((first, second) => firstStart(first) - firstStart(second))) placed.push({ ...role, tone: pickTone(role, placed) })
  return roles.map((role) => placed.find((other) => other.index === role.index))
}
