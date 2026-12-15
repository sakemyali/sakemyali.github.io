import { HALF, PITCH } from '../engine/constants.js'
import { tileAt } from '../engine/grid.js'
import { zoneOfY, zoneRects } from '../engine/zone.js'
import { ruleForZone } from '../zones.js'

const SPEED = 1.2
const TOUCH = 0.25
const EDGE = 3
const TAP_REACH = 12 * PITCH
const STRIDE = 0.5

export function ringShape(grid, charge) {
  const diagonal = Math.hypot(grid.width, grid.height)
  return {
    reach: TAP_REACH + (diagonal - TAP_REACH) * charge * charge,
    speed: SPEED * diagonal,
    sigma: PITCH * (3 + 5 * charge),
    power: 0.8 + 0.5 * charge,
  }
}

export function rowRules(grid, nameOfRow) {
  const rules = []
  for (let row = grid.base; row < grid.base + grid.rows; row++) rules.push(ruleForZone(nameOfRow(row)))
  return rules
}

export function ruleAt(wave, row) {
  return wave.rules[row - wave.base] || ruleForZone(zoneOfY(wave.rects, row * PITCH + HALF))
}

export function touchTile(grid, wave, cell) {
  const { i, rule, g } = cell
  if (wave.rowOf[i] !== cell.row) {
    wave.rowOf[i] = cell.row
    wave.levels[i] = -1
    wave.touched[i] = 0
  }
  let level = wave.levels[i]
  if (level < 0) {
    level = rule.mark(wave, cell.col, cell.row, cell.dx, cell.dy, cell.distance)
    wave.levels[i] = level
  }
  if (level <= 0) {
    if (g * rule.glow > grid.heat[i]) grid.heat[i] = g * rule.glow
    return
  }
  const front = Math.min(rule.peak, g)
  if (wave.touched[i]) {
    grid.heat[i] = grid.burn[i] > 0 ? Math.max(grid.keep[i], front) : Math.max(grid.heat[i], front)
    return
  }
  if (front > grid.heat[i]) grid.heat[i] = front
  if (g < TOUCH) return
  wave.touched[i] = 1
  const hold = rule.hold(wave, cell.col, cell.row, level)
  if (hold <= 0) return
  grid.keep[i] = level
  grid.burn[i] = hold
}

function passRow(grid, wave, ring, row, cell) {
  const dy = row * PITCH + HALF - wave.y
  if (Math.abs(dy) > ring.outer) return
  const half = Math.sqrt(ring.outer * ring.outer - dy * dy)
  const last = Math.min(grid.cols - 1, Math.floor((wave.x + half) / PITCH))
  cell.rule = ruleAt(wave, row)
  cell.row = row
  cell.dy = dy
  for (let col = Math.max(0, Math.floor((wave.x - half) / PITCH)); col <= last; col++) {
    const dx = col * PITCH + HALF - wave.x
    const distance = Math.sqrt(dx * dx + dy * dy)
    if (distance < ring.inner || distance > ring.outer) continue
    const g = ring.amplitude * Math.exp(-((distance - ring.radius) ** 2) / (2 * wave.sigma * wave.sigma))
    if (g < 0.02) continue
    cell.i = tileAt(grid, col, row)
    cell.col = col
    cell.dx = dx
    cell.distance = distance
    cell.g = g
    touchTile(grid, wave, cell)
  }
}

function advanceRing(wave, grid, dt) {
  wave.age += dt
  const radius = wave.age * wave.speed
  if (radius > wave.reach + EDGE * wave.sigma) return false
  const ring = {
    radius,
    amplitude: wave.power * Math.max(0, 1 - radius / wave.reach) ** 0.6,
    inner: Math.max(0, radius - EDGE * wave.sigma),
    outer: radius + EDGE * wave.sigma,
  }
  const first = Math.max(grid.base, Math.floor((wave.y - ring.outer) / PITCH))
  const last = Math.min(grid.base + grid.rows - 1, Math.floor((wave.y + ring.outer) / PITCH))
  for (let row = first; row <= last; row++) passRow(grid, wave, ring, row, wave.cell)
  return true
}

export function stepRing(wave, grid, dt) {
  if (wave.levels.length !== grid.tileCount) return false
  const passes = Math.max(1, Math.ceil((dt * wave.speed) / (STRIDE * wave.sigma)))
  for (let pass = 0; pass < passes; pass++) if (!advanceRing(wave, grid, dt / passes)) return false
  return true
}

export function startRing(grid, point, charge, rects, rules) {
  const wave = {
    ...ringShape(grid, charge),
    x: point.x,
    y: point.y,
    col: Math.floor(point.x / PITCH),
    row: Math.floor(point.y / PITCH),
    cols: grid.cols,
    charge,
    base: grid.base,
    rects,
    rules,
    rowOf: new Int32Array(grid.tileCount).fill(-1),
    levels: new Float32Array(grid.tileCount).fill(-1),
    touched: new Uint8Array(grid.tileCount),
    cell: { i: 0, rule: null, col: 0, row: 0, dx: 0, dy: 0, distance: 0, g: 0 },
    age: 0,
  }
  grid.effects.push({ step: (current, dt) => stepRing(wave, current, dt) })
  const own = ruleAt(wave, wave.row)
  if (own.spawn) own.spawn(grid, wave, (row) => ruleAt(wave, row) === own)
  return wave
}

export function fireRing(grid, point, charge) {
  const rects = zoneRects()
  startRing(grid, point, charge, rects, rowRules(grid, (row) => zoneOfY(rects, row * PITCH + HALF)))
}
