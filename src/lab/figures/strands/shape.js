import { runningWeight } from './timeline.js'

const LANE_TOP = 0.2
const LANE_SPAN = 0.6
const TWIST_RADIUS = 0.2

function laneRow(role, roleCount, rows) {
  return rows * (LANE_TOP + (LANE_SPAN * role.slot) / Math.max(1, roleCount - 1))
}

function twistPeriod(cols) {
  return Math.max(10, cols / 7)
}

function overlapAt(roles, month, rows) {
  let weight = 0
  let lanes = 0
  for (const role of roles) {
    const running = runningWeight(role, month)
    weight += running
    lanes += running * laneRow(role, roles.length, rows)
  }
  return { twist: Math.max(0, Math.min(1, weight - 1)), centre: weight > 0 ? lanes / weight : rows / 2 }
}

export function strandPoint(role, roles, month, column, size) {
  const { cols, rows } = size
  const lane = laneRow(role, roles.length, rows)
  const overlap = overlapAt(roles, month, rows)
  const angle = (2 * Math.PI * column) / twistPeriod(cols) + (2 * Math.PI * role.slot) / roles.length
  const amount = overlap.twist * runningWeight(role, month)
  const twisted = overlap.centre + Math.sin(angle) * rows * TWIST_RADIUS
  return { row: lane + (twisted - lane) * amount, depth: Math.cos(angle) * amount }
}

export function rungSpan(roles, month, column, size) {
  const running = roles.filter((role) => runningWeight(role, month) > 0.5)
  if (running.length !== 2 || overlapAt(roles, month, size.rows).twist < 0.5) return null
  const rowsAt = running.map((role) => strandPoint(role, roles, month, column, size).row)
  return { top: Math.min(...rowsAt), bottom: Math.max(...rowsAt) }
}
