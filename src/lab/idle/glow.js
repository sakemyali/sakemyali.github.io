const TONE_STEPS = [
  { above: 0.6, tone: 10 },
  { above: 0.35, tone: 9 },
  { above: 0.15, tone: 8 },
]
const REACH = 2.2
const SPENT = 0.15

function toneFor(value) {
  const step = TONE_STEPS.find((candidate) => value > candidate.above)
  return step ? step.tone : 0
}

function paintGlow(engine, glow) {
  const { grid, overlay } = engine
  grid.near(glow.x, glow.y, glow.sigma * REACH, (i, dx, dy, distance) => {
    const tone = toneFor(glow.level * Math.exp(-(distance * distance) / (2 * glow.sigma * glow.sigma)))
    if (tone > overlay[i]) overlay[i] = tone
  })
}

export function addGlow(engine, point, sigma, level, fade) {
  engine.glows.push({ x: point.x, y: point.y, sigma, level, fade })
}

export function paintGlows(engine) {
  engine.overlay.fill(0)
  for (const glow of engine.glows) paintGlow(engine, glow)
}

export function fadeGlows(engine, dt) {
  for (const glow of engine.glows) glow.level -= glow.fade * dt
  engine.glows = engine.glows.filter((glow) => glow.level > SPENT)
}

export function clearGlows(engine) {
  engine.glows = []
  engine.overlay.fill(0)
}
