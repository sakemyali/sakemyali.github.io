const FLASH_REACH = 12
const FLASH_CORE = 4.6
const FLASH_SPIKE = 6
const SPIKES = 4

function flashTone(distance, share) {
  if (distance < 2.7) return 11
  if (distance < 3.9 || share < 0.5) return 10
  return share < 0.85 ? 9 : 8
}

function flashBead(dx, dy) {
  const distance = Math.hypot(dx, dy)
  const spike = Math.abs(Math.cos(Math.atan2(dy, dx) * SPIKES)) ** 6
  const share = distance / (FLASH_CORE + FLASH_SPIKE * spike)
  return share <= 1 ? { dx, dy, tone: flashTone(distance, share) } : null
}

function nearSide(visit, reach) {
  const beads = []
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= 1; dx++) {
      const bead = visit(dx, dy)
      if (bead) beads.push(bead)
    }
  }
  return beads
}

export const FLASH_BEADS = nearSide(flashBead, FLASH_REACH)

function speckle(a, b) {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return value - Math.floor(value)
}

function ringBead(dx, dy, radius) {
  const inset = radius - Math.hypot(dx, dy)
  if (inset < 0 || inset > 1.6 || speckle(dx, dy) < 0.2) return null
  return { dx, dy, tone: inset < 0.8 ? 8 : 9 }
}

export function ringBeads(radius) {
  return nearSide((dx, dy) => ringBead(dx, dy, radius), Math.ceil(radius))
}
