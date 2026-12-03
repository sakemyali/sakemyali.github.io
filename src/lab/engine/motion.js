import { HALF, HUE_FROM_DISTANCE, HUE_FROM_SPEED, PUSH_RATE, UNIT } from './constants.js'
import { coolingFactor, coolTile } from './heat.js'

function decayShake(grid, dt) {
  if (grid.shake <= 0) return
  grid.shake = grid.reduced ? 0 : grid.shake * Math.exp(-9 * dt)
  if (grid.shake < 0.05) grid.shake = 0
}

function frameRates(grid, dt) {
  const charge = grid.charge
  return {
    cooling: coolingFactor(dt),
    charge,
    pullRadius: charge ? (2.5 + 6 * charge.amount) * UNIT : 0,
    pullStrength: charge ? 2 + 5 * charge.amount : 0,
    pushDecay: Math.exp(-PUSH_RATE * dt),
    hueEase: 1 - Math.exp(-3 * dt),
    hueRise: 1 - Math.exp(-30 * dt),
    fade: Math.exp(-dt / (grid.reduced ? 0.35 : 1.6)),
  }
}

function pushAxis(position, velocity, i, rest, decay, dt) {
  const offset = position[i] - rest
  const speed = velocity[i]
  if (offset === 0 && speed === 0) return 0
  if (offset * offset + speed * speed < 0.0004) {
    position[i] = rest
    velocity[i] = 0
    return 0
  }
  const momentum = speed + PUSH_RATE * offset
  position[i] = (offset + momentum * dt) * decay + rest
  velocity[i] = (speed - PUSH_RATE * momentum * dt) * decay
  return 1
}

function stepPush(grid, i, rates, dt) {
  const { charge } = rates
  let restX = 0
  let restY = 0
  if (charge) {
    const dx = grid.rx[i] + HALF - charge.x
    const dy = grid.ry[i] + HALF - charge.y
    const distance = Math.sqrt(dx * dx + dy * dy) || 1
    if (distance < rates.pullRadius) {
      const reach = distance / rates.pullRadius
      const strength = (rates.pullStrength * 6.75 * reach * (1 - reach) * (1 - reach)) / distance
      restX -= dx * strength
      restY -= dy * strength
    }
  }
  return pushAxis(grid.px, grid.pvx, i, restX, rates.pushDecay, dt) + pushAxis(grid.py, grid.pvy, i, restY, rates.pushDecay, dt)
}

function wakeTile(grid, i, dt) {
  if (grid.wake[i] <= 0) return 0
  grid.wake[i] -= dt
  if (grid.wake[i] <= 0) {
    grid.wake[i] = 0
    grid.vx[i] += grid.kickX[i]
    grid.vy[i] += grid.kickY[i]
    grid.free[i] = grid.queuedFree[i]
  }
  return 1
}

function flyTile(grid, i, dt) {
  const damping = Math.exp(-grid.drag[i] * dt)
  grid.vx[i] *= damping
  grid.vy[i] *= damping
  grid.ox[i] += grid.vx[i] * dt
  grid.oy[i] += grid.vy[i] * dt
  grid.free[i] -= dt
  return 1
}

function springTile(grid, i, dt) {
  const offsetX = grid.ox[i] - grid.tx[i]
  const offsetY = grid.oy[i] - grid.ty[i]
  const speedX = grid.vx[i]
  const speedY = grid.vy[i]
  if (offsetX === 0 && offsetY === 0 && speedX === 0 && speedY === 0) return 0
  if (offsetX * offsetX + offsetY * offsetY < 0.0004 && speedX * speedX + speedY * speedY < 0.01) {
    grid.ox[i] = grid.tx[i]
    grid.oy[i] = grid.ty[i]
    grid.vx[i] = 0
    grid.vy[i] = 0
    return 0
  }
  const stiffness = grid.spring[i]
  const decay = Math.exp(-stiffness * dt)
  const momentumX = speedX + stiffness * offsetX
  const momentumY = speedY + stiffness * offsetY
  grid.ox[i] = (offsetX + momentumX * dt) * decay + grid.tx[i]
  grid.oy[i] = (offsetY + momentumY * dt) * decay + grid.ty[i]
  grid.vx[i] = (speedX - stiffness * momentumX * dt) * decay
  grid.vy[i] = (speedY - stiffness * momentumY * dt) * decay
  return 1
}

function stepOffset(grid, i, dt) {
  if (grid.drive[i] !== 0) return 1
  const woke = wakeTile(grid, i, dt)
  if (grid.free[i] > 0) return woke + flyTile(grid, i, dt)
  return woke + springTile(grid, i, dt)
}

function updateHue(grid, i, rates) {
  if (grid.mode[i] === HUE_FROM_SPEED) {
    const speed = Math.min(1, Math.sqrt(grid.vx[i] * grid.vx[i] + grid.vy[i] * grid.vy[i]) / 900)
    grid.hue[i] += (speed - grid.hue[i]) * (speed > grid.hue[i] ? rates.hueRise : rates.hueEase)
    return
  }
  if (grid.mode[i] === HUE_FROM_DISTANCE) {
    const distance = Math.min(1, Math.sqrt(grid.ox[i] * grid.ox[i] + grid.oy[i] * grid.oy[i]) / (7 * UNIT))
    if (distance > grid.hue[i]) grid.hue[i] = distance
  }
}

function fadeTint(grid, i, fade) {
  if (grid.reduced) {
    grid.tint[i] *= fade
    if (grid.tint[i] < 0.03) grid.tint[i] = 0
    return
  }
  if (grid.drive[i] !== 0 || grid.free[i] > 0 || grid.wake[i] > 0) return
  if (grid.ox[i] === 0 && grid.oy[i] === 0 && grid.tx[i] === 0 && grid.ty[i] === 0) grid.tint[i] = 0
  else grid.tint[i] *= fade
}

function stepTint(grid, i, rates) {
  if (grid.tint[i] <= 0) return 0
  updateHue(grid, i, rates)
  fadeTint(grid, i, rates.fade)
  return 1
}

export function stepTiles(grid, dt) {
  grid.effects = grid.effects.filter((effect) => effect.step(grid, dt))
  decayShake(grid, dt)
  const rates = frameRates(grid, dt)
  let moving = 0
  for (let i = 0; i < grid.tileCount; i++) {
    moving += stepPush(grid, i, rates, dt)
    moving += stepOffset(grid, i, dt)
    moving += stepTint(grid, i, rates)
    moving += coolTile(grid, i, dt, rates.cooling)
  }
  return moving + (grid.shake > 0 ? 1 : 0)
}
