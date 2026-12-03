import { buildLut, HUES, labToHex, LEVELS } from './colour.js'
import { PAINTERS } from './painters.js'

export const PITCH = 9
export const UNIT = 14
const SIZE = PITCH - 1
const HALF = SIZE / 2
const BRUSH = 4.24 * PITCH
const DAB = 0.16
const PUSH_W = 17
export const BASE_W = 8
const HOLD_MS = 2000
const SKIP = 'a, button, input, select, textarea, label, summary, [role="button"], [data-grid-skip], [data-lab-skip]'
const TEXT = '[data-lab-text]'
const CLEAR = '[data-field-clear]'
const FIGURE = '[data-grid-figure]'
const WAIT = '[data-grid-wait]'
const SCATTER_MS = 1600
const PAD = 4
const FUZZ = 2.4 * PITCH
const TONES = ['#C9C9C3', '#8E8E88', '#55554F', '#FF4A1C']
const GREYS = ['#F6F6F3', '#EDEDE9', '#E4E4DF', '#DBDBD5', '#D2D2CC', '#C9C9C3']
const TONE0 = 2 + GREYS.length
const COLOUR0 = TONE0 + TONES.length
const SHADE_SPEED = 90
const SURFACE = '#FFFFFF'
const CUT = '#FAFAF8'
const BANDS = 6
const BAND0 = COLOUR0 + HUES * LEVELS
const LIT = 0.3
const FLOATS = ['ox', 'oy', 'vx', 'vy', 'tx', 'ty', 'px', 'py', 'pvx', 'pvy', 'free', 'wake', 'ivx', 'ivy', 'qfree', 'gy', 'drag', 'm', 'c', 'heat', 'burn', 'keep']

function shades(palette) {
  const colours = buildLut(palette).slice(1)
  const fire = palette.stops.map(labToHex)
  const pad = [...fire, ...Array(BANDS - fire.length).fill(fire[fire.length - 1])]
  return { lut: [null, SURFACE, ...GREYS, ...TONES, ...colours, ...pad], bands: fire.length }
}

const hash = (a, b) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return v - Math.floor(v)
}

export function createEngine(canvas, { variant, palette, reduced, page = false }) {
  const ctx = canvas.getContext('2d')
  const e = { t: 0, effects: [], reduced, n: 0, cols: 0, rows: 0, base: 0, width: 0, height: 0, view: { top: 0, height: 0 }, charge: null, shake: 0 }
  const born = performance.now()
  let current = variant
  let look = shades(palette)
  let under = new Uint8Array(0)
  let grain = new Float32Array(0)
  let drop = new Uint8Array(0)
  let speck = new Float32Array(0)
  let tone = new Uint8Array(0)
  let clears = []
  let figures = []
  let heroBottom = Infinity
  let trail = null
  const waits = new WeakMap()
  let serial = 1
  let dpr = 1
  let raf = 0
  let last = 0
  let dirty = true
  let press = null
  const counts = new Int32Array(BAND0 + BANDS)
  const starts = new Int32Array(counts.length)
  let order = new Int32Array(0)
  let bucket = new Int32Array(0)
  const pointer = { x: -1e4, y: -1e4, inside: false }
  const scrollTop = () => (page ? window.scrollY : 0)

  e.next = () => ++serial

  e.take = (i, id) => {
    e.tag[i] = id
    e.drive[i] = 0
    e.wake[i] = 0
    e.free[i] = 0
    e.tx[i] = 0
    e.ty[i] = 0
    e.gy[i] = 0
    e.drag[i] = 0
    e.w[i] = BASE_W
    e.mode[i] = 0
  }

  e.at = (col, row) => (col < 0 || col >= e.cols || row < e.base || row >= e.base + e.rows ? -1 : (row % e.rows) * e.cols + col)

  e.near = (x, y, r, fn) => {
    const c0 = Math.max(0, Math.floor((x - r) / PITCH))
    const c1 = Math.min(e.cols - 1, Math.floor((x + r) / PITCH))
    const r0 = Math.max(e.base, Math.floor((y - r) / PITCH))
    const r1 = Math.min(e.base + e.rows - 1, Math.floor((y + r) / PITCH))
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const i = e.at(col, row)
        const dx = e.rx[i] + HALF - x
        const dy = e.ry[i] + HALF - y
        const d = Math.sqrt(dx * dx + dy * dy)
        if (d <= r) fn(i, dx, dy, d)
      }
    }
  }

  const markRow = (row) => {
    const start = (row % e.rows) * e.cols
    under.fill(0, start, start + e.cols)
    const y0 = row * PITCH
    const y1 = y0 + SIZE
    for (const r of clears) {
      const dy = y1 < r.top ? r.top - y1 : y0 > r.bottom ? y0 - r.bottom : 0
      if (dy > FUZZ) continue
      const c0 = Math.max(0, Math.floor((r.left - FUZZ) / PITCH))
      const c1 = Math.min(e.cols - 1, Math.floor((r.right + FUZZ) / PITCH))
      for (let col = c0; col <= c1; col++) {
        const x0 = col * PITCH
        const x1 = x0 + SIZE
        const dx = x1 < r.left ? r.left - x1 : x0 > r.right ? x0 - r.right : 0
        const i = start + col
        if (dx === 0 && dy === 0) under[i] = 2
        else if (under[i] === 0 && dx * dx + dy * dy <= FUZZ * FUZZ) under[i] = 1
      }
    }
  }

  const initRow = (row) => {
    const start = (row % e.rows) * e.cols
    const end = start + e.cols
    for (const k of FLOATS) e[k].fill(0, start, end)
    e.w.fill(BASE_W, start, end)
    e.tag.fill(0, start, end)
    e.drive.fill(0, start, end)
    e.mode.fill(0, start, end)
    tone.fill(0, start, end)
    if (e.terrain) {
      e.terrain.h.fill(0, start, end)
      e.terrain.rise.fill(0, start, end)
    }
    for (let col = 0; col < e.cols; col++) {
      e.rx[start + col] = col * PITCH
      e.ry[start + col] = row * PITCH
      grain[start + col] = hash(col, row) - 0.5
      drop[start + col] = hash(col + 0.37, row + 0.71) < 0.55 ? 1 : 0
      speck[start + col] = hash(col + 0.53, row + 0.19)
    }
    markRow(row)
  }

  const wantedBase = () => {
    if (!page) return 0
    const margin = Math.ceil(e.height / PITCH / 2)
    return Math.max(0, Math.floor(scrollTop() / PITCH) - margin)
  }

  const shift = (next) => {
    const old = e.base
    if (next === old) return
    e.base = next
    let from = next
    let to = next + e.rows
    if (Math.abs(next - old) < e.rows) {
      if (next > old) from = old + e.rows
      else to = old
    }
    for (let row = from; row < to; row++) initRow(row)
    dirty = true
  }

  const alloc = () => {
    const cols = Math.ceil(e.width / PITCH)
    const screen = Math.ceil(e.height / PITCH)
    const rows = page ? screen + 2 * Math.ceil(screen / 2) + 1 : screen
    const n = cols * rows
    e.cols = cols
    e.rows = rows
    e.n = n
    e.base = wantedBase()
    for (const k of ['rx', 'ry', 'w', ...FLOATS]) e[k] = new Float32Array(n)
    e.tag = new Int32Array(n)
    e.drive = new Uint8Array(n)
    e.mode = new Uint8Array(n)
    order = new Int32Array(n)
    bucket = new Int32Array(n)
    under = new Uint8Array(n)
    grain = new Float32Array(n)
    drop = new Uint8Array(n)
    speck = new Float32Array(n)
    tone = new Uint8Array(n)
    e.effects = []
    e.knot = null
    e.terrain = null
    for (let row = e.base; row < e.base + rows; row++) initRow(row)
  }

  const step = (dt) => {
    e.t += dt
    e.effects = e.effects.filter((fx) => fx.step(e, dt))
    const { rx, ry, ox, oy, vx, vy, tx, ty, px, py, pvx, pvy, free, wake, w, gy, drag, m, c, heat, burn, keep, drive, mode } = e
    const cool = 0.878 ** (dt * 60)
    if (e.shake > 0) {
      e.shake = e.reduced ? 0 : e.shake * Math.exp(-9 * dt)
      if (e.shake < 0.05) e.shake = 0
    }
    const pull = e.charge
    const pullR = pull ? (2.5 + 6 * pull.k) * UNIT : 0
    const pullA = pull ? 2 + 5 * pull.k : 0
    const ep = Math.exp(-PUSH_W * dt)
    const em = 1 - Math.exp(-3 * dt)
    const rise = 1 - Math.exp(-30 * dt)
    const fade = Math.exp(-dt / (e.reduced ? 0.35 : 1.6))
    let moving = 0
    for (let i = 0; i < e.n; i++) {
      const cx = rx[i] + HALF
      const cy = ry[i] + HALF
      let gx = 0
      let gyy = 0
      if (pull) {
        const dx = cx - pull.x
        const dy = cy - pull.y
        const d = Math.sqrt(dx * dx + dy * dy) || 1
        if (d < pullR) {
          const u = d / pullR
          const k = (pullA * 6.75 * u * (1 - u) * (1 - u)) / d
          gx -= dx * k
          gyy -= dy * k
        }
      }
      let x = px[i] - gx
      let v = pvx[i]
      if (x !== 0 || v !== 0) {
        if (x * x + v * v < 0.0004) {
          px[i] = gx
          pvx[i] = 0
        } else {
          const q = v + PUSH_W * x
          px[i] = (x + q * dt) * ep + gx
          pvx[i] = (v - PUSH_W * q * dt) * ep
          moving++
        }
      }
      x = py[i] - gyy
      v = pvy[i]
      if (x !== 0 || v !== 0) {
        if (x * x + v * v < 0.0004) {
          py[i] = gyy
          pvy[i] = 0
        } else {
          const q = v + PUSH_W * x
          py[i] = (x + q * dt) * ep + gyy
          pvy[i] = (v - PUSH_W * q * dt) * ep
          moving++
        }
      }

      if (drive[i] === 0) {
        if (wake[i] > 0) {
          moving++
          wake[i] -= dt
          if (wake[i] <= 0) {
            wake[i] = 0
            vx[i] += e.ivx[i]
            vy[i] += e.ivy[i]
            free[i] = e.qfree[i]
          }
        }
        if (free[i] > 0) {
          moving++
          vy[i] += gy[i] * dt
          const k = Math.exp(-drag[i] * dt)
          vx[i] *= k
          vy[i] *= k
          ox[i] += vx[i] * dt
          oy[i] += vy[i] * dt
          free[i] -= dt
        } else {
          const xo = ox[i] - tx[i]
          const yo = oy[i] - ty[i]
          const a = vx[i]
          const b = vy[i]
          if (xo !== 0 || yo !== 0 || a !== 0 || b !== 0) {
            if (xo * xo + yo * yo < 0.0004 && a * a + b * b < 0.01) {
              ox[i] = tx[i]
              oy[i] = ty[i]
              vx[i] = 0
              vy[i] = 0
            } else {
              const om = w[i]
              const ew = Math.exp(-om * dt)
              const qa = a + om * xo
              const qb = b + om * yo
              ox[i] = (xo + qa * dt) * ew + tx[i]
              oy[i] = (yo + qb * dt) * ew + ty[i]
              vx[i] = (a - om * qa * dt) * ew
              vy[i] = (b - om * qb * dt) * ew
              moving++
            }
          }
        }
      } else moving++

      if (c[i] > 0) {
        moving++
        if (mode[i] === 1) {
          const s = Math.min(1, Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i]) / 900)
          m[i] += (s - m[i]) * (s > m[i] ? rise : em)
        } else if (mode[i] === 2) {
          const s = Math.min(1, Math.sqrt(ox[i] * ox[i] + oy[i] * oy[i]) / (7 * UNIT))
          if (s > m[i]) m[i] = s
        }
        if (e.reduced) {
          c[i] *= fade
          if (c[i] < 0.03) c[i] = 0
        } else if (drive[i] === 0 && free[i] <= 0 && wake[i] <= 0) {
          if (ox[i] === 0 && oy[i] === 0 && tx[i] === 0 && ty[i] === 0) c[i] = 0
          else c[i] *= fade
        }
      }

      if (heat[i] > 0) {
        moving++
        if (burn[i] > 0) {
          burn[i] -= dt
          if (heat[i] < keep[i]) heat[i] = keep[i]
        } else {
          heat[i] *= cool
          if (heat[i] < 0.003) heat[i] = 0
        }
      }
    }
    return moving + (e.shake > 0 ? 1 : 0)
  }

  const paintFigures = () => {
    const t = e.reduced ? 0 : (performance.now() - born) / 1000
    const top = Math.floor(e.view.top / PITCH) - 1
    const bottom = Math.ceil((e.view.top + e.height) / PITCH) + 1
    const now = performance.now()
    let changed = false
    let live = false
    for (const f of figures) {
      const held = waits.get(f.el)
      const seen = f.r0 <= bottom && f.r0 + f.rows - 1 >= top
      if (held.since === undefined && seen && !held.waiting) held.since = now
      const shown = held.waiting || held.since === undefined ? -1 : held.since === null || e.reduced ? 2 : (now - held.since) / SCATTER_MS
      if (shown >= 1) held.since = null
      else if (shown >= 0) live = true
      const r0 = Math.max(f.r0, e.base)
      const r1 = Math.min(f.r0 + f.rows - 1, e.base + e.rows - 1)
      if (r0 > r1) continue
      if (f.paint === PAINTERS.hero && seen) live = true
      for (let row = r0; row <= r1; row++) {
        for (let col = 0; col < f.cols; col++) {
          const i = e.at(f.c0 + col, row)
          if (i < 0) continue
          const v = speck[i] < shown ? f.paint(col, row - f.r0, f.cols, f.rows, t) : 0
          if (tone[i] !== v) {
            tone[i] = v
            changed = true
          }
        }
      }
    }
    return { changed, live: live && !e.reduced }
  }

  const watch = () => {
    let woke = false
    for (const f of figures) {
      const held = waits.get(f.el)
      const waiting = !!f.el.closest(WAIT)
      if (held.waiting && !waiting) held.since = performance.now()
      if (held.waiting !== waiting) woke = true
      held.waiting = waiting
    }
    if (woke) {
      dirty = true
      wake()
    }
  }

  const draw = () => {
    const { rx, ry, ox, oy, vx, vy, px, py, m, c, heat } = e
    const { lut, bands } = look
    const top = e.view.top
    const W = canvas.width
    const H = canvas.height
    const hair = Math.max(1, Math.round(dpr))
    const sx = e.shake > 0 ? Math.round((Math.random() - 0.5) * 2 * e.shake * dpr) : 0
    const sy = e.shake > 0 ? Math.round((Math.random() - 0.5) * 2 * e.shake * dpr) : 0
    const lift = Math.round(top * dpr)
    const X = (x) => Math.round(x * dpr) + sx
    const Y = (y) => Math.round(y * dpr) - lift + sy
    counts.fill(0)
    for (let i = 0; i < e.n; i++) {
      const y = ry[i] + oy[i] + py[i] - top
      if (y < -PITCH || y > e.height) {
        bucket[i] = -1
        continue
      }
      const flying = ox[i] !== 0 || oy[i] !== 0
      let u = under[i]
      if (flying) {
        const j = e.at(Math.floor((rx[i] + ox[i] + HALF) / PITCH), Math.floor((ry[i] + oy[i] + HALF) / PITCH))
        u = j >= 0 ? under[j] : 0
      }
      const clear = u === 2 || (u === 1 && drop[i] === 1)
      let b = 0
      if (!clear) {
        if (heat[i] > 0 && heat[i] + grain[i] * 0.12 >= LIT) {
          b = BAND0 + Math.min(bands - 1, Math.floor(((heat[i] + grain[i] * 0.12 - LIT) / (1 - LIT)) * bands))
        } else if (c[i] > 0) {
          let a = c[i]
          if (!e.reduced) {
            const s = Math.sqrt(ox[i] * ox[i] + oy[i] * oy[i]) / (UNIT * 1.2) + Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i]) / (UNIT * 16)
            if (s < a) a = s
          }
          const level = Math.min(LEVELS, Math.round(a * LEVELS))
          if (level > 0) b = COLOUR0 + Math.round(Math.min(1, Math.max(0, m[i])) * (HUES - 1)) * LEVELS + level - 1
        }
        if (!b && tone[i]) b = TONE0 + tone[i] - 1
        if (!b && flying && !e.reduced) {
          const level = Math.min(GREYS.length, Math.round((Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i]) / SHADE_SPEED) * GREYS.length))
          if (level > 0) b = 1 + level
        }
      }
      if (!b && (Math.round(px[i] * dpr) !== 0 || Math.round(py[i] * dpr) !== 0 || flying)) b = 1
      bucket[i] = b
      if (b) counts[b]++
    }
    let sum = 0
    for (let b = 0; b < counts.length; b++) {
      starts[b] = sum
      sum += counts[b]
    }
    for (let i = 0; i < e.n; i++) if (bucket[i] > 0) order[starts[bucket[i]]++] = i
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = SURFACE
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = CUT
    ctx.beginPath()
    for (let col = 0; col <= e.cols; col++) ctx.rect(X(col * PITCH + SIZE), 0, hair, H)
    for (let row = Math.floor(top / PITCH) - 1; row * PITCH - top < e.height + PITCH; row++) ctx.rect(0, Y(row * PITCH + SIZE), W, hair)
    ctx.fill()
    const square = (i, grow) => {
      const x = rx[i] + ox[i] + px[i]
      const y = ry[i] + oy[i] + py[i]
      const x0 = X(x)
      const y0 = Y(y)
      ctx.rect(x0 - (grow < 0 ? hair : 0), y0 - (grow < 0 ? hair : 0), X(x + SIZE) - x0 + Math.abs(grow) * hair, Y(y + SIZE) - y0 + Math.abs(grow) * hair)
    }
    const plain = counts[1]
    ctx.fillStyle = CUT
    ctx.beginPath()
    for (let k = 0; k < plain; k++) square(order[k], 1)
    ctx.fill()
    ctx.fillStyle = SURFACE
    ctx.beginPath()
    for (let k = 0; k < plain; k++) square(order[k], 0)
    for (let k = plain; k < sum; k++) square(order[k], -2)
    ctx.fill()
    let k = plain
    for (let b = 2; b < counts.length; b++) {
      const count = counts[b]
      if (!count) continue
      ctx.fillStyle = lut[b]
      ctx.beginPath()
      for (const end = k + count; k < end; k++) square(order[k], 0)
      ctx.fill()
    }
  }

  const dab = (x, y, sigma, amount) => {
    e.near(x, y, sigma * 2.8, (i, dx, dy, d) => {
      const g = Math.exp(-(d * d) / (2 * sigma * sigma))
      if (g >= 0.02) e.heat[i] = Math.min(1, e.heat[i] + amount * g)
    })
  }

  const brush = (dt) => {
    const x = pointer.x
    const y = pointer.y + e.view.top
    const sigma = y > heroBottom ? BRUSH / 2 : BRUSH
    const from = trail || { x, y }
    const steps = Math.min(48, Math.floor(Math.hypot(x - from.x, y - from.y) / (0.8 * PITCH)))
    if (steps === 0) dab(x, y, sigma, DAB * Math.min(3, dt * 60))
    for (let s = 1; s <= steps; s++) dab(from.x + ((x - from.x) * s) / steps, from.y + ((y - from.y) * s) / steps, sigma, DAB)
    trail = { x, y }
  }

  const chargeAt = (now) => (press ? Math.min(1, (now - press.at) / HOLD_MS) : 0)

  const frame = (now) => {
    raf = 0
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    e.view.top = scrollTop()
    shift(wantedBase())
    if (press && !e.reduced) {
      const k = chargeAt(now)
      if (current.hold) current.hold(e, press.x, press.y, k, dt)
      else e.charge = { x: press.x, y: press.y, k }
    }
    if (pointer.inside && !e.reduced) brush(dt)
    else trail = null
    const moving = step(dt)
    const art = paintFigures()
    if (moving || dirty || art.changed) draw()
    dirty = false
    if ((moving || e.effects.length || press || art.live) && document.visibilityState === 'visible') raf = requestAnimationFrame(frame)
  }

  const wake = () => {
    if (raf || document.visibilityState !== 'visible') return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  const box = (r, top) => ({ left: r.left - PAD, right: r.right + PAD, top: r.top + top - PAD, bottom: r.bottom + top + PAD })

  const measure = () => {
    const top = scrollTop()
    const range = document.createRange()
    clears = []
    for (const el of document.querySelectorAll(CLEAR)) {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) clears.push(box(r, top))
    }
    for (const el of document.querySelectorAll(TEXT)) {
      range.selectNodeContents(el)
      for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) clears.push(box(r, top))
    }
    figures = []
    for (const el of document.querySelectorAll(FIGURE)) {
      const paint = PAINTERS[el.getAttribute('data-grid-figure')]
      const r = el.getBoundingClientRect()
      if (!paint) continue
      const c0 = Math.max(0, Math.ceil(r.left / PITCH))
      const r0 = Math.ceil((r.top + top) / PITCH)
      const cols = Math.min(e.cols, Math.floor(r.right / PITCH)) - c0
      const rows = Math.floor((r.bottom + top) / PITCH) - r0
      if (cols < 2 || rows < 2) continue
      if (!waits.has(el)) waits.set(el, { waiting: !!el.closest(WAIT), since: undefined })
      figures.push({ el, paint, c0, r0, cols, rows })
    }
    const hero = figures.find((f) => f.paint === PAINTERS.hero)
    heroBottom = hero ? (hero.r0 + hero.rows) * PITCH : Infinity
    watch()
    tone.fill(0)
    for (let row = e.base; row < e.base + e.rows; row++) markRow(row)
    dirty = true
    wake()
  }

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    e.width = document.documentElement.clientWidth
    e.height = document.documentElement.clientHeight
    e.view.top = scrollTop()
    e.view.height = e.height
    canvas.width = Math.round(e.width * dpr)
    canvas.height = Math.round(e.height * dpr)
    alloc()
    measure()
  }

  const onScroll = () => {
    if (!page) {
      measure()
      return
    }
    dirty = true
    wake()
  }
  const onMove = (ev) => {
    if (ev.pointerType === 'touch') return
    pointer.x = ev.clientX
    pointer.y = ev.clientY
    pointer.inside = true
    wake()
  }
  const onOut = (ev) => {
    if (ev.relatedTarget) return
    pointer.inside = false
    wake()
  }
  const onDown = (ev) => {
    if (ev.button !== 0 || (ev.target instanceof Element && ev.target.closest(SKIP))) return
    if (page && e.reduced) return
    press = { x: ev.clientX, y: ev.clientY + scrollTop(), at: performance.now() }
    wake()
  }
  const onUp = (ev) => {
    if (ev.pointerType === 'touch') pointer.inside = false
    if (!press) return
    const power = 0.3 + 0.7 * chargeAt(performance.now())
    const { x, y } = press
    press = null
    e.charge = null
    if (e.reduced) current.still(e, x, y, power)
    else current.fire(e, x, y, power)
    wake()
  }
  const onVisible = () => {
    if (document.visibilityState === 'visible') wake()
    else if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }

  resize()
  const grown = page && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => raf !== -1 && measure()) : null
  if (grown) grown.observe(document.body)
  const flags = typeof MutationObserver !== 'undefined' ? new MutationObserver(() => raf !== -1 && watch()) : null
  if (flags) flags.observe(document.documentElement, { attributes: true, attributeFilter: ['data-grid-wait'], subtree: true })
  window.addEventListener('resize', resize)
  window.addEventListener('scroll', onScroll, { passive: true })
  if (document.fonts) document.fonts.ready.then(() => raf !== -1 && measure())
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerdown', onDown)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  document.addEventListener('pointerout', onOut)
  document.addEventListener('visibilitychange', onVisible)

  return {
    setVariant(next) {
      if (press && current.hold) current.fire(e, press.x, press.y, 0.3)
      press = null
      e.charge = null
      current = next
      wake()
    },
    setPalette(next) {
      look = shades(next)
      dirty = true
      wake()
    },
    measure,
    destroy() {
      if (raf) cancelAnimationFrame(raf)
      raf = -1
      if (grown) grown.disconnect()
      if (flags) flags.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      document.removeEventListener('pointerout', onOut)
      document.removeEventListener('visibilitychange', onVisible)
    },
  }
}
