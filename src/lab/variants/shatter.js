import { clamp, cubicInOut } from '../../lib/motion.js'
import { UNIT } from '../engine/constants.js'
import { paintTile } from './paint.js'

const GRAVITY = 2600

function smooth(progress) {
  return progress * progress * (3 - 2 * progress)
}

function launchShard(grid, i, id, dx, dy, distance, radius, power) {
  grid.take(i, id)
  grid.drive[i] = 1
  const theta = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.6
  const speed = (300 + 700 * power) * (0.55 + 0.65 * Math.random()) * (1 - (0.4 * distance) / radius)
  const vx = Math.cos(theta) * speed
  const vy = Math.sin(theta) * speed - (250 + 450 * power) * (0.4 + 0.6 * Math.random())
  paintTile(grid, i, (1 - vy / Math.hypot(vx, vy)) / 2)
  return { i, vx, vy, startX: grid.ox[i], startY: grid.oy[i], fly: 0.65 + 0.35 * power + 0.15 * Math.random(), lag: 0.14 + (0.12 * distance) / radius }
}

function landShard(grid, i) {
  grid.ox[i] = 0
  grid.oy[i] = 0
  grid.vx[i] = 0
  grid.vy[i] = 0
  grid.drive[i] = 0
}

function flightTime(shard, flight) {
  const rewound = (flight.time - shard.fly - shard.lag) / flight.rewind
  if (rewound <= 0) return { rewound, tau: Math.min(flight.time, shard.fly) }
  return { rewound, tau: shard.fly * (1 - cubicInOut(clamp(rewound))) }
}

function moveShard(grid, shard, flight, carry, dt) {
  const { i } = shard
  const { rewound, tau } = flightTime(shard, flight)
  const x = shard.vx * tau + shard.startX * carry
  const y = shard.vy * tau + 0.5 * GRAVITY * tau * tau + shard.startY * carry
  if (rewound >= 1) {
    landShard(grid, i)
    return false
  }
  if (dt > 0) {
    grid.vx[i] = (x - grid.ox[i]) / dt
    grid.vy[i] = (y - grid.oy[i]) / dt
  }
  grid.ox[i] = x
  grid.oy[i] = y
  return true
}

function stepShatter(flight, grid, dt) {
  flight.time += dt
  const carry = 1 - smooth(clamp(flight.time / 0.25))
  let alive = false
  for (const shard of flight.shards) {
    if (grid.tag[shard.i] !== flight.id || grid.drive[shard.i] !== 1) continue
    if (moveShard(grid, shard, flight, carry, dt)) alive = true
  }
  return alive
}

function fire(grid, x, y, power) {
  const id = grid.next()
  const radius = (3 + 7 * power) * UNIT
  const shards = []
  grid.near(x, y, radius, (i, dx, dy, distance) => {
    if (distance > radius * (0.72 + 0.28 * Math.random())) return
    shards.push(launchShard(grid, i, id, dx, dy, distance, radius, power))
  })
  const flight = { id, shards, rewind: 0.75 + 0.2 * power, time: 0 }
  grid.effects.push({ step: (current, dt) => stepShatter(flight, current, dt) })
}

function still(grid, x, y, power) {
  const radius = (3 + 7 * power) * UNIT
  grid.near(x, y, radius, (i, dx, dy, distance) => {
    if (distance <= radius * (0.72 + 0.28 * Math.random())) paintTile(grid, i, (1 - dy / (distance || 1)) / 2)
  })
}

export const shatter = {
  key: '2',
  name: 'Shatter',
  line: 'Cells inside a ragged disc break loose and fly on ballistic arcs under gravity, hang for a beat, then play their own flight backwards to land where they started.',
  colour: 'launch angle, upward hottest',
  fire,
  still,
}
