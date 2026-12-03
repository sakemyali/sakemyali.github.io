import { gaussian } from '../lib/pixel.js'
import { PITCH, UNIT } from './engine.js'

const HALF = (PITCH - 1) / 2
const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u)
const inOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2)
const smooth = (u) => u * u * (3 - 2 * u)
const ray = (theta) => 0.35 + 0.65 * Math.abs(Math.cos(theta * 4.5)) ** 3

function paint(e, i, m) {
  e.c[i] = 1
  e.m[i] = m
  e.mode[i] = 0
}

function farthest(e, x, y) {
  const top = e.view.top - y
  const bottom = e.view.top + e.height - y
  return Math.max(Math.hypot(x, top), Math.hypot(e.width - x, top), Math.hypot(x, bottom), Math.hypot(e.width - x, bottom))
}

const shockwave = {
  key: '1',
  name: 'Shockwave',
  line: 'One ring runs out from the click and throws every cell it passes outward; the cells then come home in a wave that starts at the far edges and closes on the centre.',
  colour: 'distance travelled',
  fire(e, x, y, power) {
    const id = e.next()
    const out = 1500
    const back = 1500
    const amp = 260 + 1000 * power
    const reach = 5 * UNIT * (0.6 + power)
    const far = Math.min(farthest(e, x, y), reach * Math.sqrt(amp / 50 - 1))
    const start = far / out + 0.25
    for (let i = 0; i < e.n; i++) {
      const dx = e.rx[i] + HALF - x
      const dy = e.ry[i] + HALF - y
      const d = Math.sqrt(dx * dx + dy * dy)
      const v = (amp / (1 + (d / reach) ** 2)) * (0.9 + 0.2 * Math.random())
      if (v < 50 || d > far) continue
      e.take(i, id)
      const k = v / (d || 1)
      e.wake[i] = d / out + 0.0001
      e.ivx[i] = dx * k
      e.ivy[i] = dy * k
      e.drag[i] = 4.5
      e.qfree[i] = Math.max(0.12, start + (far - d) / back - d / out)
      e.w[i] = 6
      e.mode[i] = 2
      e.m[i] = 0
      e.c[i] = 1
    }
  },
  still(e, x, y, power) {
    const R = (8 + 14 * power) * UNIT
    e.near(x, y, R, (i, dx, dy, d) => {
      if (Math.floor(d / UNIT) % 3 === 0) paint(e, i, 1 - d / R)
    })
  },
}

const shatter = {
  key: '2',
  name: 'Shatter',
  line: 'Cells inside a ragged disc break loose and fly on ballistic arcs under gravity, hang for a beat, then play their own flight backwards to land where they started.',
  colour: 'launch angle, upward hottest',
  fire(e, x, y, power) {
    const id = e.next()
    const R = (3 + 7 * power) * UNIT
    const cells = []
    e.near(x, y, R, (i, dx, dy, d) => {
      if (d > R * (0.72 + 0.28 * Math.random())) return
      e.take(i, id)
      e.drive[i] = 1
      const theta = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.6
      const speed = (300 + 700 * power) * (0.55 + 0.65 * Math.random()) * (1 - (0.4 * d) / R)
      const vx = Math.cos(theta) * speed
      const vy = Math.sin(theta) * speed - (250 + 450 * power) * (0.4 + 0.6 * Math.random())
      paint(e, i, (1 - vy / Math.hypot(vx, vy)) / 2)
      cells.push({ i, vx, vy, bx: e.ox[i], by: e.oy[i], fly: 0.65 + 0.35 * power + 0.15 * Math.random(), lag: 0.14 + (0.12 * d) / R })
    })
    const gravity = 2600
    const rewind = 0.75 + 0.2 * power
    let t = 0
    e.effects.push({
      step(e, dt) {
        t += dt
        const carry = 1 - smooth(clamp01(t / 0.25))
        let alive = false
        for (const p of cells) {
          const i = p.i
          if (e.tag[i] !== id || e.drive[i] !== 1) continue
          const u = (t - p.fly - p.lag) / rewind
          const tau = u <= 0 ? Math.min(t, p.fly) : p.fly * (1 - inOut(clamp01(u)))
          const x = p.vx * tau + p.bx * carry
          const y = p.vy * tau + 0.5 * gravity * tau * tau + p.by * carry
          if (u >= 1) {
            e.ox[i] = 0
            e.oy[i] = 0
            e.vx[i] = 0
            e.vy[i] = 0
            e.drive[i] = 0
            continue
          }
          alive = true
          if (dt > 0) {
            e.vx[i] = (x - e.ox[i]) / dt
            e.vy[i] = (y - e.oy[i]) / dt
          }
          e.ox[i] = x
          e.oy[i] = y
        }
        return alive
      },
    })
  },
  still(e, x, y, power) {
    const R = (3 + 7 * power) * UNIT
    e.near(x, y, R, (i, dx, dy, d) => {
      if (d <= R * (0.72 + 0.28 * Math.random())) paint(e, i, (1 - dy / (d || 1)) / 2)
    })
  },
}

const implode = {
  key: '3',
  name: 'Implode, then burst',
  line: 'Holding draws the cells around the press into a tight, slowly turning knot; letting go flings them out as a nine-pointed starburst before they spring home.',
  colour: 'speed',
  hold(e, x, y, k) {
    if (!e.knot) e.knot = { id: e.next(), cells: [], R: 0 }
    const knot = e.knot
    const R = (4 + 8 * k) * UNIT
    knot.R = R
    const pull = Math.min(0.85, 0.15 + 1.2 * k)
    e.near(x, y, R, (i, dx, dy, d) => {
      if (e.tag[i] !== knot.id) {
        e.take(i, knot.id)
        e.w[i] = 7
        e.mode[i] = 1
        knot.cells.push(i)
      }
      const p = pull * (1 - (d / R) ** 2)
      e.tx[i] = -dx * p - dy * p * 0.3
      e.ty[i] = -dy * p + dx * p * 0.3
      e.c[i] = 1
    })
  },
  fire(e, x, y, power) {
    const knot = e.knot
    e.knot = null
    const id = e.next()
    const R = Math.max(knot ? knot.R : 0, (3 + 6 * power) * UNIT)
    const burst = (i) => {
      const dx = e.rx[i] + HALF + e.ox[i] - x
      const dy = e.ry[i] + HALF + e.oy[i] - y
      const home = Math.hypot(e.rx[i] + HALF - x, e.ry[i] + HALF - y)
      const d = Math.sqrt(dx * dx + dy * dy) || 1
      const theta = Math.atan2(dy, dx)
      const speed = (500 + 1500 * power) * (0.35 + 0.65 * clamp01(1 - home / R)) * ray(theta) * (0.85 + 0.3 * Math.random())
      e.take(i, id)
      e.vx[i] = (dx / d) * speed
      e.vy[i] = (dy / d) * speed
      e.free[i] = 0.26 + 0.16 * power
      e.drag[i] = 3.2
      e.w[i] = 6.5
      e.mode[i] = 1
      e.c[i] = 1
    }
    if (knot) for (const i of knot.cells) if (e.tag[i] === knot.id) burst(i)
    e.near(x, y, R, (i) => {
      if (e.tag[i] !== id) burst(i)
    })
  },
  still(e, x, y, power) {
    const R = (4 + 8 * power) * UNIT
    e.near(x, y, R, (i, dx, dy, d) => {
      if (ray(Math.atan2(dy, dx)) > 0.6) paint(e, i, 1 - d / R)
    })
  },
}

function patch(e, x, y, power) {
  const w = Math.min(e.cols, Math.round(((10 + 20 * power) * UNIT) / PITCH))
  const h = Math.min(e.rows, Math.round(((6 + 8 * power) * UNIT) / PITCH))
  const c0 = Math.max(0, Math.min(e.cols - w, Math.round(x / PITCH - w / 2)))
  const r0 = Math.max(e.base, Math.min(e.base + e.rows - h, Math.round(y / PITCH - h / 2)))
  const slots = []
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) slots.push(e.at(c0 + c, r0 + r))
  return slots
}

function shuffled(n) {
  const a = Array.from({ length: n }, (_, k) => k)
  for (let k = n - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1))
    ;[a[k], a[j]] = [a[j], a[k]]
  }
  return a
}

const sort = {
  key: '4',
  name: 'Scramble and sort',
  line: 'The blast shuffles a block of cells; they then sort themselves home in radix passes, as push_swap does, each pass splitting the stack on one bit of every cell’s rank.',
  colour: 'rank in the sorted order',
  fire(e, x, y, power) {
    const id = e.next()
    const slots = patch(e, x, y, power)
    const n = slots.length
    if (n < 2) return
    let seq = shuffled(n)
    const place = () => {
      for (let s = 0; s < n; s++) {
        const i = slots[seq[s]]
        if (e.tag[i] !== id) continue
        e.tx[i] = e.rx[slots[s]] - e.rx[i]
        e.ty[i] = e.ry[slots[s]] - e.ry[i]
        e.c[i] = 1
      }
    }
    slots.forEach((i, rank) => {
      e.take(i, id)
      e.w[i] = 18
      paint(e, i, rank / (n - 1))
      const a = Math.random() * Math.PI * 2
      const v = 200 + 500 * power * Math.random()
      e.vx[i] += Math.cos(a) * v
      e.vy[i] += Math.sin(a) * v
    })
    place()
    const bits = Math.ceil(Math.log2(n))
    let pass = 0
    let t = 0
    let next = 0.55
    e.effects.push({
      step(e, dt) {
        t += dt
        if (t < next) return true
        const bit = pass
        seq = [...seq.filter((r) => !((r >> bit) & 1)), ...seq.filter((r) => (r >> bit) & 1)]
        place()
        pass++
        next += 0.42
        return pass < bits
      },
    })
  },
  still(e, x, y, power) {
    const slots = patch(e, x, y, power)
    const seq = shuffled(slots.length)
    slots.forEach((i, s) => paint(e, i, seq[s] / Math.max(1, slots.length - 1)))
  },
}

function walks(count, steps) {
  return Array.from({ length: count }, () => {
    const lateral = [0]
    for (let k = 1; k <= steps; k++) lateral.push(lateral[k - 1] + gaussian(Math.random) * 0.6)
    return lateral
  })
}

function ranks(values) {
  const order = values.map((v, k) => [v, k]).sort((a, b) => a[0] - b[0])
  const out = new Array(values.length)
  order.forEach(([, k], r) => (out[k] = r / Math.max(1, values.length - 1)))
  return out
}

function wave(e, x, y, charge) {
  const diag = Math.hypot(e.width, e.height)
  const reach = (0.2 + 0.8 * charge) * diag
  const speed = 1.7 * diag
  const sigma = 5.5 * PITCH * Math.min(1.4, 0.35 + 2.1 * charge)
  const seen = new Uint8Array(e.n)
  let age = 0
  e.effects.push({
    step(e, dt) {
      age += dt
      const R = age * speed
      if (R > reach + 2 * sigma || seen.length !== e.n) return false
      const amp = (0.7 + 0.75 * charge) * Math.max(0, 1 - R / reach) ** 1.2
      const inner = Math.max(0, R - 3 * sigma)
      const outer = R + 3 * sigma
      for (let i = 0; i < e.n; i++) {
        const dx = e.rx[i] + HALF - x
        const dy = e.ry[i] + HALF - y
        if (Math.abs(dx) > outer || Math.abs(dy) > outer) continue
        const d = Math.sqrt(dx * dx + dy * dy)
        if (d < inner || d > outer) continue
        const g = Math.exp(-((d - R) * (d - R)) / (2 * sigma * sigma))
        const v = Math.min(1, amp * g)
        if (v > e.heat[i]) e.heat[i] = v
        if (!seen[i] && g > 0.25 && v >= 0.3) {
          seen[i] = 1
          if (Math.random() < 0.45 + 0.3 * charge) {
            e.burn[i] = (0.15 + 0.85 * Math.random()) * (0.35 + 0.8 * charge)
            e.keep[i] = Math.min(v, 0.8 + 0.15 * Math.random())
          }
        }
      }
      return true
    },
  })
}

function stamp(e, x, y, sigma, level) {
  e.near(x, y, sigma * 2.6, (i, dx, dy, d) => {
    const v = Math.min(1, level * Math.exp(-(d * d) / (2 * sigma * sigma)))
    if (v > e.heat[i]) e.heat[i] = v
  })
}

const paths = {
  key: '5',
  name: 'Path burst',
  line: 'Holding builds heat under the press; letting go sends a ring of heat across the grid and fires several dozen random walks out from the point, like a Monte Carlo run fanning out, each one a trail of tiles burning hottest at its head and cooling behind it.',
  colour: 'heat, in stepped fire bands',
  hold(e, x, y, k, dt) {
    const sigma = PITCH * (5 + 25 * k)
    const core = 3.7 * (0.45 + 0.5 * k)
    const rise = 1 - Math.exp(-10 * dt)
    e.near(x, y, sigma * 2.6, (i, dx, dy, d) => {
      const target = Math.min(1, core * Math.exp(-(d * d) / (2 * sigma * sigma)))
      if (target > e.heat[i]) e.heat[i] += (target - e.heat[i]) * rise
      if (e.burn[i] < 0.05) e.burn[i] = 0.05
    })
    e.shake = Math.max(e.shake, 1 + 3.5 * k)
  },
  fire(e, x, y, power) {
    const charge = clamp01((power - 0.3) / 0.7)
    wave(e, x, y, charge)
    stamp(e, x, y, PITCH * (1 + 7.5 * charge), 1.4)
    e.shake = 4 + 16 * charge
    const count = Math.round(22 + 26 * power)
    const length = 12 + 22 * power
    const steps = Math.ceil(length) + 1
    const lateral = walks(count, steps)
    const heads = lateral.map((w, p) => {
      const theta = ((p + Math.random() * 0.6) / count) * Math.PI * 2
      return { w, ux: Math.cos(theta), uy: Math.sin(theta), at: 0 }
    })
    const out = 0.45 + 0.3 * power
    let t = 0
    e.effects.push({
      step(e, dt) {
        t += dt
        const reach = Math.min(1, t / out) * length
        for (const h of heads) {
          for (let a = h.at; a <= reach; a += 0.3) {
            const k = Math.min(steps - 1, Math.floor(a))
            const w = h.w[k] + (h.w[k + 1] - h.w[k]) * (a - k)
            const i = e.at(Math.floor((x + (h.ux * a - h.uy * w) * UNIT) / PITCH), Math.floor((y + (h.uy * a + h.ux * w) * UNIT) / PITCH))
            if (i >= 0) {
              e.heat[i] = 1
              e.burn[i] = 0
            }
          }
          h.at = reach
        }
        return t < out
      },
    })
  },
  still(e, x, y, power) {
    const count = Math.round(22 + 26 * power)
    const length = 12 + 22 * power
    const steps = Math.ceil(length)
    const lateral = walks(count, steps)
    const colour = ranks(lateral.map((w) => w[steps]))
    lateral.forEach((w, p) => {
      const theta = (p / count) * Math.PI * 2
      const ux = Math.cos(theta)
      const uy = Math.sin(theta)
      for (let a = 1; a <= steps; a++) {
        const i = e.at(Math.floor((x + (ux * a - uy * w[a]) * UNIT) / PITCH), Math.floor((y + (uy * a + ux * w[a]) * UNIT) / PITCH))
        if (i >= 0) paint(e, i, colour[p])
      }
    })
  },
}

function field(e) {
  if (e.terrain && e.terrain.n === e.n) return e.terrain
  const terrain = {
    id: e.next(),
    n: e.n,
    h: new Float32Array(e.n),
    rise: new Float32Array(e.n),
    flux: new Float32Array(e.n),
    lift: 0,
    age: 0,
    running: false,
  }
  e.terrain = terrain
  return terrain
}

function mound(power) {
  return { R: (4 + 7 * power) * UNIT, H: 1.6 + 3.4 * power }
}

const erosion = {
  key: '6',
  name: 'Erosion',
  line: 'The blast lifts a mound of cells; then material slides downhill wherever a slope is steeper than its resting angle, a thermal erosion step, until the ground is flat again.',
  colour: 'height, like a relief map',
  fire(e, x, y, power) {
    const f = field(e)
    const { R, H } = mound(power)
    e.near(x, y, R, (i, dx, dy, d) => {
      const target = f.h[i] + H * (1 - (d / R) ** 2) ** 2
      if (target > f.rise[i]) f.rise[i] = target
    })
    f.lift = 0.32
    f.age = 0
    if (f.running) return
    f.running = true
    const { h, rise, flux } = f
    e.effects.push({
      step(e, dt) {
        if (e.terrain !== f) return false
        f.age += dt
        if (f.lift > 0) {
          f.lift -= dt
          const k = 1 - Math.exp(-14 * dt)
          for (let i = 0; i < f.n; i++) if (rise[i] > h[i]) h[i] += (rise[i] - h[i]) * k
          if (f.lift <= 0) rise.fill(0)
        } else {
          const talus = 0.3 * Math.exp(-f.age / 0.8)
          const rate = Math.min(0.16, 6 * (dt / 3))
          const slide = (i, j, weight) => {
            const diff = h[i] - h[j]
            const over = Math.abs(diff) - talus * (weight < 1 ? Math.SQRT2 : 1)
            if (over <= 0) return
            const move = Math.sign(diff) * over * rate * weight
            flux[i] -= move
            flux[j] += move
          }
          for (let sub = 0; sub < 3; sub++) {
            flux.fill(0)
            for (let row = 0; row < e.rows; row++) {
              for (let col = 0; col < e.cols; col++) {
                const i = row * e.cols + col
                if (col + 1 < e.cols) slide(i, i + 1, 1)
                if (row + 1 < e.rows) {
                  slide(i, i + e.cols, 1)
                  if (col + 1 < e.cols) slide(i, i + e.cols + 1, Math.SQRT1_2)
                  if (col > 0) slide(i, i + e.cols - 1, Math.SQRT1_2)
                }
              }
            }
            for (let i = 0; i < f.n; i++) h[i] += flux[i]
          }
          if (f.age > 0.5) {
            const k = Math.exp(-(0.4 + 1.3 * (f.age - 0.5)) * dt)
            for (let i = 0; i < f.n; i++) h[i] *= k
          }
        }
        let top = 0
        for (let i = 0; i < f.n; i++) {
          const v = h[i]
          if (v > top) top = v
          if (v < 0.004 && e.drive[i] === 0) continue
          if (e.drive[i] === 0 || e.tag[i] !== f.id) {
            if (v < 0.004) continue
            e.take(i, f.id)
            e.drive[i] = 1
          }
          const col = i % e.cols
          const left = col > 0 ? h[i - 1] : v
          const right = col + 1 < e.cols ? h[i + 1] : v
          const nx = -(right - left) * 0.5 * UNIT * 1.2
          const ny = -v * UNIT * 0.85
          if (dt > 0) {
            e.vx[i] = (nx - e.ox[i]) / dt
            e.vy[i] = (ny - e.oy[i]) / dt
          }
          e.ox[i] = nx
          e.oy[i] = ny
          e.c[i] = 1
          e.m[i] = Math.min(1, v / 4)
          if (v < 0.004 && f.lift <= 0) e.drive[i] = 0
        }
        if (top < 0.004 && f.lift <= 0) {
          h.fill(0)
          f.running = false
          return false
        }
        return true
      },
    })
  },
  still(e, x, y, power) {
    const { R } = mound(power)
    e.near(x, y, R, (i, dx, dy, d) => {
      const level = (1 - (d / R) ** 2) ** 2
      paint(e, i, Math.floor(level * 5) / 5)
    })
  },
}

export const VARIANTS = [shockwave, shatter, implode, sort, paths, erosion]
