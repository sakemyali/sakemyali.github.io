import { PITCH } from '../engine/constants.js'
import { addHeat } from '../engine/heat.js'
import { explodeAt } from '../engine/press.js'
import { zoneAt } from '../engine/zone.js'
import { BEAD, snap } from './beads.js'
import { addGlow } from './glow.js'
import { CLASH_CHARGE } from './levels.js'
import { FLASH_BEADS, ringBeads } from './shapes.js'

const FLASH_SECONDS = 0.1
const RING_SECONDS = 0.4
const RING_START = 7
const RING_GROWTH = 13
const EMBER_COUNT = 18
const EMBER_SECONDS = 0.55
const EMBER_SPREAD = 1.9
const FLASH_HEAT = 0.9
const FLASH_SHAKE = 3
const GLOW_SIGMA = 2.2 * PITCH
const GLOW_FADE = 2.2

function showBeads(engine, clash, beads) {
  for (const bead of beads) {
    engine.beads.particles.push({ x: snap(clash.point.x + clash.facing * bead.dx * BEAD), y: snap(clash.point.y + bead.dy * BEAD), tone: bead.tone })
  }
}

function ember(clash) {
  const angle = Math.PI + (Math.random() - 0.5) * 2 * EMBER_SPREAD
  const speed = 60 + 110 * Math.random()
  return { x: clash.point.x, y: clash.point.y, vx: clash.facing * Math.cos(angle) * speed, vy: Math.sin(angle) * speed, tone: Math.random() < 0.5 ? 8 : 9 }
}

function pointerZone(engine) {
  const { pointer } = engine
  return zoneAt(document.elementFromPoint(pointer.x, pointer.y), pointer.y)
}

function explode(engine, clash) {
  explodeAt(engine, clash.target, pointerZone(engine), Math.max(clash.charge, CLASH_CHARGE))
  if (engine.press) engine.press.at = performance.now()
  clash.embers = Array.from({ length: EMBER_COUNT }, () => ember(clash))
  clash.exploded = true
}

function showEmbers(engine, clash, dt) {
  for (const spark of clash.embers) {
    spark.x += spark.vx * dt
    spark.y += spark.vy * dt
    engine.beads.particles.push({ x: snap(spark.x), y: snap(spark.y), tone: spark.tone })
  }
}

function showRing(engine, clash, since) {
  if (since <= RING_SECONDS) showBeads(engine, clash, ringBeads(RING_START + (RING_GROWTH * since) / RING_SECONDS))
}

function stepClash(engine, clash, dt) {
  clash.age += dt
  if (clash.age < FLASH_SECONDS) {
    showBeads(engine, clash, FLASH_BEADS)
    return true
  }
  if (!clash.exploded) explode(engine, clash)
  const since = clash.age - FLASH_SECONDS
  showRing(engine, clash, since)
  showEmbers(engine, clash, dt)
  return since < EMBER_SECONDS
}

export function startClash(engine, { point, target, facing, charge }) {
  const clash = { point, target, facing, charge, age: 0, exploded: false, embers: [] }
  engine.grid.shake = Math.max(engine.grid.shake, FLASH_SHAKE)
  addHeat(engine.grid, point.x + facing * 2 * PITCH, point.y, 2 * PITCH, FLASH_HEAT)
  addGlow(engine, { x: point.x - facing * 2 * PITCH, y: point.y }, GLOW_SIGMA, 1, GLOW_FADE)
  engine.idleEffects.push({ step: (current, dt) => stepClash(current, clash, dt) })
}
