const GREYS = [3, 2, 1]

function runTogether(role, other) {
  return role.start < other.end && other.start < role.end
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
  for (const role of [...roles].sort((first, second) => first.start - second.start)) placed.push({ ...role, tone: pickTone(role, placed) })
  return roles.map((role) => placed.find((other) => other.index === role.index))
}
