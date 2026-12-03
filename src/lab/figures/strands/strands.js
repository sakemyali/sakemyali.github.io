import { chaos, hasStrand, monthAt, presence, readRoles } from './timeline.js'
import { withTones } from './tones.js'
import { rungSpan, strandPoint } from './shape.js'
import { createParticles, createRungs, flowedPosition, flowOffset } from './flow.js'
import { createParting, easeParting, partPoint } from './parting.js'
import { scatterPoint } from './scatter.js'
import { createFocus, easeFocus, particleTone, rungVisible } from './focus.js'
import { clearLevels, createLevels, levelAt, plot, plotRung } from './levels.js'

const NOISE_ROWS = 0.45
const NOISE_COLS = 0.04
const SEED = 2026
const BACK_THINNING = 0.6

function createState(cols, rows) {
  const everyRole = readRoles()
  const roles = withTones(everyRole.filter(hasStrand).map((role, slot) => ({ ...role, slot })))
  return {
    size: { cols, rows },
    roles,
    particles: roles.map((role) => createParticles(cols, SEED + role.index * 101)),
    rungs: createRungs(cols),
    parting: createParting(),
    focus: createFocus(everyRole.length),
    levels: createLevels(cols, rows),
    clock: 0,
  }
}

function restingPoint(state, role, particle, offset) {
  const { cols, rows } = state.size
  const position = flowedPosition(particle.base, offset)
  const month = monthAt(position)
  const column = position * cols
  const strand = strandPoint(role, state.roles, month, column, state.size)
  const fray = chaos(role, month)
  return {
    month,
    depth: strand.depth,
    col: column + particle.spreadCol * fray * cols * NOISE_COLS,
    row: strand.row + particle.spreadRow * fray * rows * NOISE_ROWS,
  }
}

function isHidden(role, particle, resting) {
  if (particle.keep >= presence(role, resting.month)) return true
  return resting.depth < 0 && particle.back < -resting.depth * BACK_THINNING
}

function placeParticle(state, role, particle, frame) {
  const resting = restingPoint(state, role, particle, frame.offset)
  if (isHidden(role, particle, resting)) return
  const tone = particleTone(state.focus, role, particle)
  if (!tone) return
  const parted = frame.moving ? partPoint(resting, state.parting, state.size.rows, particle.turn) : resting
  const point = frame.moving ? scatterPoint(parted, frame.heatAt, state.size, particle.turn, state.clock) : parted
  plot(state.levels, point.col, point.row, tone, resting.depth)
}

function placeRungs(state, offset) {
  state.rungs.forEach((base, index) => {
    if (!rungVisible(state.focus, (index * 0.618) % 1)) return
    const position = flowedPosition(base, offset)
    const column = position * state.size.cols
    const span = rungSpan(state.roles, monthAt(position), column, state.size)
    if (span) plotRung(state.levels, column, span)
  })
}

function render(state, frame) {
  clearLevels(state.levels)
  placeRungs(state, frame.offset)
  state.roles.forEach((role, slot) => {
    for (const particle of state.particles[slot]) placeParticle(state, role, particle, frame)
  })
}

function stepStrands(state, seconds, heatAt, context) {
  const moving = seconds > 0
  state.clock += seconds
  easeFocus(state.focus, context?.focus ?? null, seconds)
  if (moving) easeParting(state.parting, context?.pointer ?? null, seconds)
  render(state, { offset: flowOffset(state.clock), moving, heatAt })
}

export function createStrands(cols, rows) {
  const state = createState(cols, rows)
  render(state, { offset: 0, moving: false, heatAt: () => 0 })
  return {
    step: (seconds, heatAt, context) => stepStrands(state, seconds, heatAt, context),
    level: (col, row) => levelAt(state.levels, col, row),
  }
}
