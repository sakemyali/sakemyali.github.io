import { CUT, HEAT_BASE, LIT, OVERLAY_BASE, PITCH, SIZE, SURFACE, TONE_BASE } from './constants.js'

function shakeOffset(shake, dpr) {
  if (shake <= 0) return 0
  return Math.round((Math.random() - 0.5) * 2 * shake * dpr)
}

function projectionFor(engine) {
  const { grid, dpr } = engine
  return {
    dpr,
    hair: Math.max(1, Math.round(dpr)),
    shakeX: shakeOffset(grid.shake, dpr),
    shakeY: shakeOffset(grid.shake, dpr),
    lift: Math.round(grid.view.top * dpr),
  }
}

function screenX(projection, x) {
  return Math.round(x * projection.dpr) + projection.shakeX
}

function screenY(projection, y) {
  return Math.round(y * projection.dpr) - projection.lift + projection.shakeY
}

function tileBand(engine, i) {
  const { grid } = engine
  const { bands } = engine.look
  const y = grid.ry[i] - grid.view.top
  if (y < -PITCH || y > grid.height) return -1
  if (engine.overlay[i]) return OVERLAY_BASE + engine.overlay[i] - 1
  const glow = grid.heat[i] + engine.grain[i] * 0.12
  if (grid.heat[i] > 0 && glow >= LIT) return HEAT_BASE + Math.min(bands - 1, Math.floor(((glow - LIT) / (1 - LIT)) * bands))
  if (engine.figureTone[i]) return TONE_BASE + engine.figureTone[i] - 1
  return 0
}

function classifyTiles(engine) {
  const { counts, bucket } = engine
  counts.fill(0)
  for (let i = 0; i < engine.grid.tileCount; i++) {
    const band = tileBand(engine, i)
    bucket[i] = band
    if (band > 0) counts[band]++
  }
}

function sortTiles(engine) {
  const { counts, starts, order, bucket } = engine
  let total = 0
  for (let band = 0; band < counts.length; band++) {
    starts[band] = total
    total += counts[band]
  }
  for (let i = 0; i < engine.grid.tileCount; i++) if (bucket[i] > 0) order[starts[bucket[i]]++] = i
  return total
}

function paintGridLines(engine, projection) {
  const { context, grid } = engine
  const width = engine.canvas.width
  const height = engine.canvas.height
  const top = grid.view.top
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.fillStyle = SURFACE
  context.fillRect(0, 0, width, height)
  context.fillStyle = CUT
  context.beginPath()
  for (let col = 0; col <= grid.cols; col++) context.rect(screenX(projection, col * PITCH + SIZE), 0, projection.hair, height)
  for (let row = Math.floor(top / PITCH) - 1; row * PITCH - top < grid.height + PITCH; row++) context.rect(0, screenY(projection, row * PITCH + SIZE), width, projection.hair)
  context.fill()
}

function addSquare(engine, projection, i, outset) {
  const { grid } = engine
  const x = grid.rx[i]
  const y = grid.ry[i]
  const left = screenX(projection, x)
  const top = screenY(projection, y)
  const grow = outset * projection.hair
  engine.context.rect(left - grow, top - grow, screenX(projection, x + SIZE) - left + 2 * grow, screenY(projection, y + SIZE) - top + 2 * grow)
}

function addSquares(engine, projection, from, to, outset) {
  for (let k = from; k < to; k++) addSquare(engine, projection, engine.order[k], outset)
}

function paintTiles(engine, projection, total) {
  const { context, counts } = engine
  context.fillStyle = SURFACE
  context.beginPath()
  addSquares(engine, projection, 0, total, 1)
  context.fill()
  let start = 0
  for (let band = 1; band < counts.length; band++) {
    const count = counts[band]
    if (!count) continue
    context.fillStyle = engine.look.lut[band]
    context.beginPath()
    addSquares(engine, projection, start, start + count, 0)
    context.fill()
    start += count
  }
}

export function draw(engine) {
  const projection = projectionFor(engine)
  classifyTiles(engine)
  const total = sortTiles(engine)
  paintGridLines(engine, projection)
  paintTiles(engine, projection, total)
}
