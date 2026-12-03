import { HUES, LEVELS } from '../colour.js'
import { CLEAR_EDGE, CLEAR_FULL, CUT, GREYS, HALF, HEAT_BASE, LIT, PITCH, PLAIN_BAND, SHADE_SPEED, SIZE, SURFACE, TINT_BASE, TONE_BASE, UNIT } from './constants.js'
import { tileAt } from './grid.js'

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

function clearanceUnder(engine, i, flying) {
  const { grid } = engine
  if (!flying) return engine.clearance[i]
  const landing = tileAt(grid, Math.floor((grid.rx[i] + grid.ox[i] + HALF) / PITCH), Math.floor((grid.ry[i] + grid.oy[i] + HALF) / PITCH))
  return landing >= 0 ? engine.clearance[landing] : 0
}

function isCleared(engine, i, flying) {
  const level = clearanceUnder(engine, i, flying)
  return level === CLEAR_FULL || (level === CLEAR_EDGE && engine.dropout[i] === 1)
}

function tintBand(grid, i) {
  let amount = grid.tint[i]
  if (!grid.reduced) {
    const motion = Math.sqrt(grid.ox[i] * grid.ox[i] + grid.oy[i] * grid.oy[i]) / (UNIT * 1.2) + Math.sqrt(grid.vx[i] * grid.vx[i] + grid.vy[i] * grid.vy[i]) / (UNIT * 16)
    if (motion < amount) amount = motion
  }
  const level = Math.min(LEVELS, Math.round(amount * LEVELS))
  if (level <= 0) return 0
  return TINT_BASE + Math.round(Math.min(1, Math.max(0, grid.hue[i])) * (HUES - 1)) * LEVELS + level - 1
}

function shadeBand(grid, i) {
  const speed = Math.sqrt(grid.vx[i] * grid.vx[i] + grid.vy[i] * grid.vy[i])
  const level = Math.min(GREYS.length, Math.round((speed / SHADE_SPEED) * GREYS.length))
  return level > 0 ? 1 + level : 0
}

function colourBand(engine, i, flying) {
  const { grid } = engine
  const { bands } = engine.look
  const glow = grid.heat[i] + engine.grain[i] * 0.12
  if (grid.heat[i] > 0 && glow >= LIT) return HEAT_BASE + Math.min(bands - 1, Math.floor(((glow - LIT) / (1 - LIT)) * bands))
  const tint = grid.tint[i] > 0 ? tintBand(grid, i) : 0
  if (tint) return tint
  if (engine.figureTone[i]) return TONE_BASE + engine.figureTone[i] - 1
  if (flying && !grid.reduced) return shadeBand(grid, i)
  return 0
}

function tileBand(engine, i) {
  const { grid } = engine
  const y = grid.ry[i] + grid.oy[i] + grid.py[i] - grid.view.top
  if (y < -PITCH || y > grid.height) return -1
  const flying = grid.ox[i] !== 0 || grid.oy[i] !== 0
  const band = isCleared(engine, i, flying) ? 0 : colourBand(engine, i, flying)
  if (band) return band
  const pushed = Math.round(grid.px[i] * engine.dpr) !== 0 || Math.round(grid.py[i] * engine.dpr) !== 0
  return pushed || flying ? PLAIN_BAND : 0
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

function addSquare(engine, projection, i, grow) {
  const { grid } = engine
  const x = grid.rx[i] + grid.ox[i] + grid.px[i]
  const y = grid.ry[i] + grid.oy[i] + grid.py[i]
  const left = screenX(projection, x)
  const top = screenY(projection, y)
  const outset = grow < 0 ? projection.hair : 0
  const extra = Math.abs(grow) * projection.hair
  engine.context.rect(left - outset, top - outset, screenX(projection, x + SIZE) - left + extra, screenY(projection, y + SIZE) - top + extra)
}

function addSquares(engine, projection, from, to, grow) {
  for (let k = from; k < to; k++) addSquare(engine, projection, engine.order[k], grow)
}

function paintTiles(engine, projection, total) {
  const { context, counts } = engine
  const plain = counts[PLAIN_BAND]
  context.fillStyle = CUT
  context.beginPath()
  addSquares(engine, projection, 0, plain, 1)
  context.fill()
  context.fillStyle = SURFACE
  context.beginPath()
  addSquares(engine, projection, 0, plain, 0)
  addSquares(engine, projection, plain, total, -2)
  context.fill()
  let start = plain
  for (let band = PLAIN_BAND + 1; band < counts.length; band++) {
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
