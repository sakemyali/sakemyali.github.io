const RADIUS = 12
const EASE_SECONDS = 0.15

export function createParting() {
  return { col: 0, row: 0, strength: 0 }
}

export function easeParting(parting, pointer, seconds) {
  if (pointer) {
    parting.col = pointer.col
    parting.row = pointer.row
  }
  const target = pointer ? 1 : 0
  parting.strength += (target - parting.strength) * (1 - Math.exp(-seconds / EASE_SECONDS))
}

function partingRadius(rows) {
  return Math.min(RADIUS, rows * 0.5)
}

export function partPoint(point, parting, rows, turn) {
  if (parting.strength < 0.01) return point
  const radius = partingRadius(rows)
  const across = point.col - parting.col
  const down = point.row - parting.row
  const distance = Math.hypot(across, down)
  if (distance >= radius) return point
  const push = (1 - distance / radius) ** 2 * radius * parting.strength
  const angle = distance > 0.001 ? Math.atan2(down, across) : turn
  return { col: point.col + Math.cos(angle) * push, row: point.row + Math.sin(angle) * push }
}
