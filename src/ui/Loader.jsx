import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { colours, reducedMotion } from '../lib/pixel.js'
import { clamp, cubicInOut, cubicOut, fit, smoothstep } from '../lib/motion.js'
import { beginRun, blockById, blockList, fontsReady, getRoute, isReady, markBuilt, outsideBuild, setBusy, showLayers, startIntro, subscribe, unwait } from '../lib/plan.js'

const INK = colours.ink
const PAGE = '#FFFFFF'
const ACCENT = colours.accent
const GREY = colours.dark
const MONO = '12px "Geist Mono", ui-monospace, monospace'
const NAME_FONT = '11px "Geist Mono", ui-monospace, monospace'

const FIRST = {
  fontWait: 0.5,
  giveUp: 3,
  enter: 0.25,
  move: 0.36,
  moveFar: 0.7,
  moveDist: 3000,
  press: 0.12,
  drag: 0.62,
  typeChar: 0.0625,
  typeJitter: 0.0075,
  rest: 0.2,
  anchor: 0.3,
  pen: 0.5,
  penFar: 0.9,
  sample: 0.32,
  flood: 0.42,
  nudge: 0.45,
  settle: 0.15,
  self: 0.3,
  selfGap: 0.1,
  fill: 0.45,
  fillGap: 0.15,
  fade: 0.35,
  exit: 0.4,
  tickGap: 0.03,
  skip: 0.2,
  parts: 8,
  extra: 2,
  total: 5.6,
}

const ROUTE = { self: 0.22, selfSpread: 0.16, selfGap: 0.04, fillAt: 0.24, fill: 0.3, fillSpread: 0.18, fillGap: 0.05, fade: 0.25 }

const PARTS = '[data-part], h1, h2, h3, p, nav, hr, figure, [data-grid-figure], canvas:not(.notch-cells), .notch:not(.notch-tag), button, li'
const GRID = '[data-grid-figure]'
const FIGURES = '[data-grid-figure], figure, canvas:not(.notch-cells)'
const BUTTONS = '.notch:not(.notch-tag), button'

const NEVER = 1e9

const PREFER = ['typebox', 'nudge', 'paint', 'pen', 'typeclick', 'frame']

const CREW = [
  { name: 'Ink', colour: INK },
  { name: 'Ember', colour: ACCENT },
  { name: 'Stone', colour: GREY },
]

const ARROW = 'M0 0V16L4 12.5L6.8 18.6L9.4 17.4L6.7 11.6H11.6Z'

const TOOLS = [
  { key: 'select', label: 'Select', box: '-4 -2 20 22', hot: [0, 0], fill: ARROW },
  {
    key: 'move',
    label: 'Move',
    box: '-2 -2 24 24',
    hot: [0, 0],
    fill: ARROW,
    line: 'M15 9V19M10 14H20M13.5 10.5L15 9L16.5 10.5M13.5 17.5L15 19L16.5 17.5M11.5 12.5L10 14L11.5 15.5M18.5 12.5L20 14L18.5 15.5',
  },
  { key: 'marquee', label: 'Frame', box: '-10 -10 26 26', hot: [0, 0], line: 'M0 -8V-2M0 2V8M-8 0H-2M2 0H8M6 6H8.5M11.5 6H14V8.5M14 11.5V14H11.5M8.5 14H6V11.5M6 8.5V6' },
  { key: 'type', label: 'Type', box: '-10 -10 20 20', hot: [0, 0], line: 'M-3.5 -9H3.5M-3.5 9H3.5M0 -9V9M-2 0H2' },
  { key: 'pen', label: 'Pen', box: '-2 -2 21 21', hot: [0, 0], fill: 'M0 0L9 3L13 8L8 13L3 9ZM10.5 14.5L14.5 10.5L17.5 13.5L13.5 17.5Z', cut: 'M0.8 0.8L5.6 5.6' },
  { key: 'bucket', label: 'Fill', box: '-1 -3 21 21', hot: [2, 15], fill: 'M5 8.5L11 2.5L18 9.5L12 15.5ZM2 9C0.4 11.6 0.2 15 2 15C3.8 15 3.6 11.6 2 9Z', line: 'M7.5 6Q10.5 -2.5 16 3.5' },
  { key: 'dropper', label: 'Eyedropper', box: '-2 -1 20 20', hot: [0, 16], fill: 'M0 16L1.5 12.5L9 5L11 7L3.5 14.5ZM9.8 4.2L12.5 1.5C13.7 0.3 16.7 3.3 15.5 4.5L12.8 7.2Z' },
]

const SWATCHES = [
  { key: 'ink', colour: INK },
  { key: 'pale', colour: colours.pale },
  { key: 'accent', colour: ACCENT },
]

export function Loader() {
  const { pathname } = useLocation()
  const [first, setFirst] = useState(() => (reducedMotion() || outsideBuild(pathname) ? null : pathname))
  if (reducedMotion()) return null
  return (
    <>
      {first && <FirstRun path={first} onDone={() => setFirst(null)} />}
      <RouteRuns />
    </>
  )
}

function RouteRuns() {
  const route = useSyncExternalStore(subscribe, getRoute)
  const [done, setDone] = useState(0)
  if (route.id <= done || !route.ids.length) return null
  return <RouteRun key={route.id} ids={route.ids} after={route.after} onDone={() => setDone(route.id)} />
}

function stage(canvas) {
  const ctx = canvas.getContext('2d')
  const s = { ctx, W: 0, H: 0, dpr: 1 }
  const size = () => {
    s.dpr = Math.min(window.devicePixelRatio || 1, 2)
    s.W = window.innerWidth
    s.H = window.innerHeight
    canvas.width = Math.round(s.W * s.dpr)
    canvas.height = Math.round(s.H * s.dpr)
  }
  size()
  window.addEventListener('resize', size)
  s.begin = () => {
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0)
    ctx.clearRect(0, 0, s.W, s.H)
    ctx.globalAlpha = 1
  }
  s.dispose = () => window.removeEventListener('resize', size)
  return s
}

function onScreen(r, W, H) {
  return r.width >= 2 && r.height >= 2 && Math.min(r.bottom, H) - Math.max(r.top, 0) >= 8 && r.right > 0 && r.left < W
}

function rectOf(el) {
  const r = el.getBoundingClientRect()
  if (el.tagName !== 'HR') return r
  const w = el.offsetWidth
  return { left: r.left, top: r.top, right: r.left + w, bottom: r.bottom, width: w, height: r.height }
}

function near(r, H, pad = 60) {
  return r.bottom > -pad && r.top < H + pad
}

function measureType(el) {
  const fonts = new Map()
  const chars = []
  const range = document.createRange()
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement
    if (!parent || parent.closest('.sr-only')) continue
    if (!fonts.has(parent)) {
      const cs = getComputedStyle(parent)
      fonts.set(parent, { font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, color: cs.color })
    }
    const style = fonts.get(parent)
    const text = node.data
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text[i])) continue
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const r = range.getBoundingClientRect()
      if (!r.width || !r.height) continue
      chars.push({ ch: text[i], node, i, ...style })
    }
  }
  return chars.length ? { el, chars, range } : null
}

function baselineOf(c, r) {
  const probe = document.createElement('span')
  probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'
  c.node.parentNode.insertBefore(probe, c.node.nextSibling)
  const y = probe.getBoundingClientRect().top
  probe.remove()
  return y - r.top
}

function locate(ty) {
  const bases = new Map()
  ty.live = ty.chars.map((c) => {
    ty.range.setStart(c.node, c.i)
    ty.range.setEnd(c.node, c.i + 1)
    const r = ty.range.getBoundingClientRect()
    if (!bases.has(c.font)) bases.set(c.font, baselineOf(c, r))
    return { x: r.left, y: r.top, w: r.width, h: r.height, base: bases.get(c.font) }
  })
}

function typedCount(ty, t) {
  let n = 0
  while (n < ty.at.length && ty.at[n] <= t) n++
  return n
}

function insertion(ty, k) {
  const L = ty.live
  const c = L[Math.min(k, L.length - 1)]
  return { x: k < L.length ? c.x : c.x + c.w, y: c.y, h: c.h }
}

function drawTag(ctx, f, dims, W, placed) {
  const { x, y, name } = f
  ctx.font = MONO
  ctx.textBaseline = 'middle'
  const nw = ctx.measureText(name).width
  const dw = ctx.measureText(dims).width
  const w = Math.ceil(20 + nw + 10 + dw + 6)
  const h = 18
  const spots = [
    [x - 1, y - h - 4],
    [x + 8, y + 8],
    [x + f.w - w + 1, y - h - 4],
    [x + f.w - w - 8, y + 8],
    [x + 8, y + 8 + h + 4],
  ].map(([sx, sy]) => [clamp(Math.round(sx), 4, Math.max(4, W - w - 4)), Math.round(sy)])
  const free = ([sx, sy]) => sy >= 4 && !placed.some((p) => sx < p.x + p.w + 4 && sx + w + 4 > p.x && sy < p.y + p.h + 2 && sy + h + 2 > p.y)
  const [tx, ty] = spots.find(free) || spots.find(([, sy]) => sy >= 4) || spots[1]
  placed.push({ x: tx, y: ty, w, h })
  ctx.fillStyle = INK
  ctx.fillRect(tx, ty, w, h)
  ctx.fillStyle = ACCENT
  ctx.fillRect(tx + 6, ty + 6, 6, 6)
  ctx.fillStyle = PAGE
  ctx.fillText(name, tx + 20, ty + h / 2 + 0.5)
  const a = ctx.globalAlpha
  ctx.globalAlpha = a * 0.85
  ctx.fillText(dims, tx + 30 + nw, ty + h / 2 + 0.5)
  ctx.globalAlpha = a
}

function drawFrame(ctx, f, a, t, W, placed) {
  if (a <= 0.003 || f.w < 1 || f.h < 1) return
  ctx.globalAlpha = a
  ctx.lineWidth = 1
  ctx.strokeStyle = ACCENT
  ctx.setLineDash([4, 4])
  ctx.lineDashOffset = -t * 16
  ctx.strokeRect(Math.round(f.x) + 0.5, Math.round(f.y) + 0.5, Math.max(0, Math.round(f.w) - 1), Math.max(0, Math.round(f.h) - 1))
  ctx.setLineDash([])
  for (const [px, py] of [[f.x, f.y], [f.x + f.w, f.y], [f.x, f.y + f.h], [f.x + f.w, f.y + f.h]]) {
    const ax = Math.round(px) - 3
    const ay = Math.round(py) - 3
    ctx.fillStyle = PAGE
    ctx.fillRect(ax, ay, 7, 7)
    ctx.strokeStyle = ACCENT
    ctx.strokeRect(ax + 0.5, ay + 0.5, 6, 6)
  }
  drawTag(ctx, f, `${Math.round(f.dw)} × ${Math.round(f.dh)}`, W, placed)
}

function drawGuide(ctx, v, at, from, to, a) {
  if (a <= 0.003 || to - from < 1) return
  ctx.globalAlpha = a
  ctx.strokeStyle = ACCENT
  ctx.lineWidth = 1
  ctx.beginPath()
  const p = Math.round(at) + 0.5
  if (v) {
    ctx.moveTo(p, from)
    ctx.lineTo(p, to)
  } else {
    ctx.moveTo(from, p)
    ctx.lineTo(to, p)
  }
  for (const e of [from, to]) {
    const [cx, cy] = v ? [p, e] : [e, p]
    ctx.moveTo(cx - 3, cy - 3)
    ctx.lineTo(cx + 3, cy + 3)
    ctx.moveTo(cx + 3, cy - 3)
    ctx.lineTo(cx - 3, cy + 3)
  }
  ctx.stroke()
}

const glyphs = new Map()

function glyph(key) {
  if (!glyphs.has(key)) {
    const tool = TOOLS.find((x) => x.key === key) || TOOLS[0]
    glyphs.set(key, {
      hot: tool.hot,
      fill: tool.fill ? new Path2D(tool.fill) : null,
      line: tool.line ? new Path2D(tool.line) : null,
      cut: tool.cut ? new Path2D(tool.cut) : null,
    })
  }
  return glyphs.get(key)
}

function drawGlyph(ctx, key, x, y, colour, scale) {
  const g = glyph(key)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.translate(-g.hot[0], -g.hot[1])
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (g.fill) {
    ctx.lineWidth = 2.5
    ctx.strokeStyle = PAGE
    ctx.stroke(g.fill)
    ctx.fillStyle = colour
    ctx.fill(g.fill)
  }
  if (g.cut) {
    ctx.lineWidth = 1.2
    ctx.strokeStyle = PAGE
    ctx.stroke(g.cut)
  }
  if (g.line) {
    ctx.lineWidth = 4
    ctx.strokeStyle = PAGE
    ctx.stroke(g.line)
    ctx.lineWidth = 1.5
    ctx.strokeStyle = colour
    ctx.stroke(g.line)
  }
  ctx.restore()
}

function drawName(ctx, c, x, y) {
  ctx.font = NAME_FONT
  ctx.textBaseline = 'middle'
  const w = Math.ceil(ctx.measureText(c.name).width) + 10
  const tx = Math.round(x + 14)
  const ty = Math.round(y + 20)
  ctx.fillStyle = c.colour
  ctx.fillRect(tx, ty, w, 16)
  ctx.fillStyle = PAGE
  ctx.fillText(c.name, tx + 5, ty + 8.5)
}

function cursorAt(c, t) {
  const segs = c.segs
  let prev = segs[0].to(t)
  let tool = segs[0].tool
  for (let i = 1; i < segs.length; i++) {
    const seg = segs[i]
    if (t < seg.t0) break
    const end = seg.to(t)
    if (t <= seg.t1) {
      const e = cubicInOut(clamp((t - seg.t0) / Math.max(1e-6, seg.t1 - seg.t0)))
      const dx = end.x - prev.x
      const dy = end.y - prev.y
      if (seg.kind === 'move') {
        const bow = Math.sin(Math.PI * e) * 0.14 * c.bow
        return { x: prev.x + dx * e - dy * bow, y: prev.y + dy * e + dx * bow, tool: seg.tool, kind: seg.kind, seg }
      }
      if (seg.kind === 'drag') return { x: prev.x + dx * e, y: prev.y + dy * e, tool: seg.tool, kind: seg.kind, seg }
      return { ...end, tool: seg.tool, kind: seg.kind, seg }
    }
    prev = end
    tool = seg.tool
  }
  return { ...prev, tool, kind: 'idle' }
}

function frameOf(tr, r, t) {
  const p = tr.text ? 1 : cubicInOut(fit(t, tr.start, tr.start + tr.dur))
  let x = r.left
  let y = r.top
  let w = r.width * p
  const h = r.height * p
  if (tr.text && tr.text.live) {
    const ty = tr.text
    const k = typedCount(ty, t)
    const reach = k ? insertion(ty, k).x - r.left : 2
    const full = smoothstep(ty.end, ty.end + 0.25, t)
    w = clamp(reach + (r.width - reach) * full, 2, r.width)
  }
  if (tr.nudge) {
    const q = 1 - cubicInOut(fit(t, tr.nudge.t0, tr.nudge.t1))
    x += tr.nudge.dx * q
    y += tr.nudge.dy * q
  }
  return { x, y, w, h, dw: tr.text ? w : r.width * p, dh: r.height * p, name: tr.name }
}

function drawFlood(ctx, f, t, H) {
  if (t < f.t0 || !f.el.isConnected) return
  const a = f.alpha * (1 - smoothstep(f.out, f.out + 0.35, t))
  if (a <= 0.003) return
  const r = rectOf(f.el)
  if (!near(r, H)) return
  const cx = r.left + r.width * f.fx
  const cy = r.top + r.height * f.fy
  const R = Math.hypot(Math.max(cx - r.left, r.right - cx), Math.max(cy - r.top, r.bottom - cy))
  ctx.save()
  ctx.beginPath()
  ctx.rect(r.left, r.top, r.width, r.height)
  ctx.clip()
  ctx.globalAlpha = a
  ctx.fillStyle = f.colour
  ctx.beginPath()
  ctx.arc(cx, cy, Math.max(0.1, R * cubicOut(fit(t, f.t0, f.t0 + f.dur))), 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawAnchor(ctx, x, y, colour, t, at, fade) {
  if (t < at) return
  const on = smoothstep(at, at + 0.08, t) * fade
  const handle = (1 - smoothstep(at + 0.3, at + 0.45, t)) * on
  if (handle > 0.003) {
    const L = 18 * cubicOut(fit(t, at, at + 0.2))
    ctx.globalAlpha = handle
    ctx.strokeStyle = colour
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x - L, y + 0.5)
    ctx.lineTo(x + L, y + 0.5)
    ctx.stroke()
    for (const hx of [x - L, x + L]) {
      ctx.beginPath()
      ctx.arc(hx, y + 0.5, 2.5, 0, Math.PI * 2)
      ctx.fillStyle = PAGE
      ctx.fill()
      ctx.stroke()
    }
  }
  ctx.globalAlpha = on
  ctx.fillStyle = handle > 0.5 ? colour : PAGE
  ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 7, 7)
  ctx.strokeStyle = colour
  ctx.lineWidth = 1
  ctx.strokeRect(Math.round(x) - 2.5, Math.round(y) - 2.5, 6, 6)
}

function drawPen(ctx, p, t, H) {
  if (t < p.a0 || !p.el.isConnected) return
  const fade = 1 - smoothstep(p.out, p.out + 0.35, t)
  if (fade <= 0.003) return
  const r = rectOf(p.el)
  if (!near(r, H)) return
  const y = Math.round(r.top + r.height / 2)
  const x0 = r.left
  const x1 = r.right
  if (t >= p.d0) {
    const xe = x0 + (x1 - x0) * cubicInOut(fit(t, p.d0, p.d1))
    ctx.globalAlpha = fade
    ctx.strokeStyle = p.colour
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x0, y + 0.5)
    ctx.lineTo(xe, y + 0.5)
    ctx.stroke()
  }
  drawAnchor(ctx, x0, y, p.colour, t, p.a0, fade)
  drawAnchor(ctx, x1, y, p.colour, t, p.a1, fade)
}

function drawSnap(ctx, sn, t, W, H) {
  const a = smoothstep(sn.t0 - 0.12, sn.t0, t) * (1 - smoothstep(sn.t0 + 0.35, sn.t0 + 0.6, t))
  if (a <= 0.003 || !sn.el.isConnected) return
  const r = rectOf(sn.el)
  if (!near(r, H)) return
  const x = sn.right ? r.right : r.left
  drawGuide(ctx, true, x, 0, H, a)
  drawGuide(ctx, false, r.top, 0, W, a * 0.8)
}

function drawCrew(ctx, run, t) {
  const inUse = new Set()
  for (const c of run.crew) {
    const a = smoothstep(c.in, c.in + run.enter, t) * (1 - smoothstep(c.out, c.out + run.exit, t))
    if (a <= 0.003) continue
    const p = cursorAt(c, t)
    if (t >= c.in && t < c.out && !(c.away && t >= c.free)) inUse.add(p.tool)
    for (const at of c.presses) {
      const u = (t - at) / 0.4
      if (u < 0 || u > 1) continue
      const q = c.segs.find((sg) => sg.t0 === at)
      const o = q ? q.to(t) : p
      ctx.globalAlpha = a * (1 - u) * 0.6
      ctx.strokeStyle = c.colour
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(o.x, o.y, 4 + 14 * cubicOut(u), 0, Math.PI * 2)
      ctx.stroke()
    }
    if (p.kind === 'sample') {
      const u = smoothstep(p.seg.t0, p.seg.t0 + 0.12, t)
      ctx.globalAlpha = a * u
      ctx.lineWidth = 6
      ctx.strokeStyle = PAGE
      ctx.beginPath()
      ctx.arc(p.x, p.y, 12, 0, Math.PI * 2)
      ctx.stroke()
      ctx.lineWidth = 4
      ctx.strokeStyle = ACCENT
      ctx.stroke()
    }
    ctx.globalAlpha = a
    drawGlyph(ctx, p.tool, p.x, p.y, c.colour, p.kind === 'press' || p.kind === 'sample' ? 0.88 : 1)
    drawName(ctx, c, p.x, p.y)
  }
  return inUse
}

function paint(s, run, t) {
  const { ctx, W, H } = s
  s.begin()
  for (const ty of run.types) {
    ty.on = ty.el.isConnected && t >= ty.from && t <= ty.until + 0.2
    if (ty.on && (t <= ty.end + ty.rest || near(ty.el.getBoundingClientRect(), H, 200))) locate(ty)
  }

  const rects = new Map()
  for (const tr of run.tracks) {
    if (t < tr.start || t > tr.fillAt + run.fade || !tr.el.isConnected) continue
    const r = rectOf(tr.el)
    if (near(r, H)) rects.set(tr.id, r)
  }

  for (const f of run.floods) drawFlood(ctx, f, t, H)

  for (const tr of run.tracks) {
    const r = rects.get(tr.id)
    if (!r || tr.pen) continue
    const end = tr.start + tr.dur
    const out = 1 - smoothstep(end, end + 0.35, t)
    if (out <= 0) continue
    const f = frameOf(tr, r, t)
    const curR = f.x + f.w
    const curB = f.y + f.h
    const appear = smoothstep(tr.start, tr.start + 0.1, t)
    for (const o of run.tracks) {
      const q = o === tr ? null : rects.get(o.id)
      if (!q || o.pen) continue
      for (const [v, edge, cur] of [[true, r.left, null], [true, r.right, curR], [false, r.top, null], [false, r.bottom, curB]]) {
        const hits = v ? [q.left, q.right] : [q.top, q.bottom]
        if (!hits.some((e) => Math.abs(e - edge) < 1.5)) continue
        const close = cur == null ? appear : 1 - clamp(Math.abs(cur - edge) / 40)
        const from = v ? Math.max(0, Math.min(f.y, q.top)) : Math.max(0, Math.min(f.x, q.left))
        const to = v ? Math.min(H, Math.max(curB, q.bottom)) : Math.min(W, Math.max(curR, q.right))
        drawGuide(ctx, v, edge, from, to, 0.9 * close * out)
      }
    }
  }

  const placed = []
  for (const tr of [...run.tracks].sort((x, y) => x.start - y.start)) {
    const r = rects.get(tr.id)
    if (!r || tr.pen) continue
    const a = smoothstep(tr.start, tr.start + 0.08, t) * (1 - smoothstep(tr.fillAt, tr.fillAt + run.fade, t))
    drawFrame(ctx, frameOf(tr, r, t), a, t, W, placed)
  }

  for (const p of run.pens) drawPen(ctx, p, t, H)

  for (const ty of run.types) {
    if (!ty.on || t < ty.t0) continue
    const gone = 1 - smoothstep(ty.until, ty.until + 0.15, t)
    if (gone <= 0) continue
    ctx.textBaseline = 'alphabetic'
    ty.chars.forEach((c, k) => {
      const a = clamp((t - ty.at[k]) / 0.05) * gone
      if (a <= 0) return
      ctx.globalAlpha = a
      ctx.font = c.font
      ctx.fillStyle = c.color
      const p = ty.live[k]
      ctx.fillText(c.ch, p.x, p.y + p.base)
    })
    const blink = t <= ty.end ? 1 : Math.floor((t - ty.end) / 0.25) % 2 ? 0 : 1
    const caret = blink * (1 - smoothstep(ty.end + ty.rest, ty.end + ty.rest + 0.1, t))
    if (caret > 0.003) {
      const at = insertion(ty, typedCount(ty, t))
      ctx.globalAlpha = caret
      ctx.fillStyle = ty.colour
      ctx.fillRect(Math.round(at.x), Math.round(at.y), 2, Math.round(at.h))
    }
  }

  for (const sn of run.snaps) drawSnap(ctx, sn, t, W, H)

  run.inUse = drawCrew(ctx, run, t)
  ctx.globalAlpha = 1
}

function textName(el) {
  if (el.dataset.part) return el.dataset.part
  if (el.matches(FIGURES)) return 'Figure'
  const text = (el.querySelector('.sr-only')?.textContent || el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ')
  return text.length > 22 ? `${text.slice(0, 21)}…` : text || el.tagName.toLowerCase()
}

function jitter(k) {
  const x = Math.sin(k * 78.233 + 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function byDocument(a, b) {
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
}

function solid(el) {
  const bg = getComputedStyle(el).backgroundColor
  return bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg) ? bg : null
}

function direct(s, C, swatch) {
  const { W, H } = s
  const all = blockList()
  const blockEls = new Set(all.map((b) => b.el))
  const own = (el, top) => {
    for (let up = el.parentElement; up && up !== top; up = up.parentElement) if (blockEls.has(up)) return false
    return true
  }
  const sized = (el) => {
    const r = rectOf(el)
    return r.width >= 2 && r.height >= (el.tagName === 'HR' ? 0.5 : 2)
  }
  const at = (el, fx, fy, dx = 0, dy = 0) => {
    const r0 = rectOf(el)
    const doc = { x: r0.left + r0.width * fx + dx + window.scrollX, y: r0.top + r0.height * fy + dy + window.scrollY }
    const live = () => {
      if (!el.isConnected) return { x: doc.x - window.scrollX, y: doc.y - window.scrollY }
      const r = rectOf(el)
      return { x: r.left + r.width * fx + dx, y: r.top + r.height * fy + dy }
    }
    return { doc, live }
  }
  const fixed = (x, y) => ({ doc: { x: x + window.scrollX, y: y + window.scrollY }, live: () => ({ x, y }) })
  const sw = swatch ? swatch.getBoundingClientRect() : null
  const pick = sw && sw.width > 0 ? fixed(sw.left + sw.width / 2, sw.top + sw.height / 2) : null

  const tracks = []
  const byEl = new Map()
  let serial = 0
  const make = (el, props) => {
    const tr = { id: `w${serial++}`, el, name: textName(el), start: NEVER, dur: C.self, fillAt: NEVER, ...props }
    tracks.push(tr)
    byEl.set(el, tr)
    return tr
  }

  const jobs = []
  for (const b of all) {
    if (!sized(b.el)) continue
    const els = [...b.el.querySelectorAll(PARTS)].filter((el) => own(el, b.el) && sized(el))
    const parts = []
    for (const el of els) {
      if (parts.some((p) => p.contains(el))) continue
      parts.push(el)
      if (parts.length >= C.parts) break
    }
    const first = (sel, test = () => true) => els.find((el) => el.matches(sel) && test(el))
    const cands = []
    const h1 = first('h1')
    if (h1) cands.push({ kind: 'typebox', el: h1 })
    const h2 = first('h2, h3')
    if (h2) cands.push({ kind: 'typeclick', el: h2 })
    for (const fig of els.filter((el) => el.matches(FIGURES) && rectOf(el).width * rectOf(el).height >= 4000)) {
      if (!cands.some((a) => a.el.contains(fig) || fig.contains(a.el))) cands.push({ kind: 'paint', el: fig, colour: ACCENT, alpha: 0.32, pick: true })
    }
    for (const btn of els.filter((el) => el.matches(BUTTONS))) cands.push({ kind: 'paint', el: btn, colour: solid(btn) || INK, alpha: 1, pick: false })
    for (const rule of els.filter((el) => el.tagName === 'HR' && el.offsetWidth >= 40)) cands.push({ kind: 'pen', el: rule })
    if (b.el.hasAttribute('data-topbar')) {
      const named = els.filter((el) => el.dataset.part)
      if (named[1]) cands.push({ kind: 'nudge', el: named[1] })
      if (named[0]) cands.push({ kind: 'frame', el: named[0] })
    }
    const container = make(b.el, { name: b.name, container: true, start: 0.05 + jobs.length * C.selfGap })
    const members = [...parts]
    let extra = 0
    for (const a of [...cands]) {
      if (members.includes(a.el)) continue
      if (extra >= C.extra) cands.splice(cands.indexOf(a), 1)
      else {
        members.push(a.el)
        extra++
      }
    }
    members.sort(byDocument)
    for (const el of members) if (!byEl.has(el)) make(el, {})
    jobs.push({ block: b, container, members, cands, state: 'idle', index: jobs.length, renderAt: NEVER })
  }

  const loose = []
  const walk = (node) => {
    for (const el of node.children) {
      if (blockEls.has(el)) continue
      if ([...blockEls].some((b) => el.contains(b))) walk(el)
      else if (sized(el) && !el.matches('[aria-hidden="true"], .sr-only')) loose.push(el)
    }
  }
  const content = document.getElementById('content')
  if (content) walk(content)
  for (const el of loose) {
    const job = jobs.find((j) => byDocument(el, j.block.el) < 0) || jobs[jobs.length - 1]
    if (!job || byEl.has(el)) continue
    make(el, {})
    job.members.push(el)
    job.members.sort(byDocument)
  }

  const n = jobs.length
  const total = clamp(1.6 + 0.6 * n, 3, C.total)
  const renderLen = (job) => 0.05 + Math.max(0, job.members.length - 1) * C.fillGap + C.fill
  for (const job of jobs) {
    const k = job.members.length
    job.selfLen = Math.max(0, k - 1) * C.selfGap + C.self + renderLen(job)
    const linear = 0.1 + (job.index / Math.max(1, n - 1)) * (total - 2)
    job.turn = Math.max(0.1, Math.min(linear, total - job.selfLen))
  }

  const held = new Map()
  const holdFigures = (t) => {
    for (const fig of document.querySelectorAll(GRID)) {
      if (held.has(fig)) continue
      let holder = null
      for (const tr of tracks) if (tr.el.contains(fig) && (!holder || holder.el.contains(tr.el))) holder = tr
      held.set(fig, holder)
      if (holder && holder.fillAt > t && !floods.some((f) => f.el === holder.el && f.freed)) holder.el.dataset.gridWait = ''
    }
  }
  for (const el of document.querySelectorAll('[data-grid-wait]')) delete el.dataset.gridWait
  for (const tr of tracks) tr.el.dataset.build = 'wait'

  const starts = [
    [W * 0.3, H * 0.86],
    [W * 0.6, H * 0.8],
    [W * 0.84, H * 0.62],
  ]
  const crew = CREW.map((m, i) => {
    const [x, y] = starts[i]
    const home = fixed(x, y)
    return { ...m, segs: [{ to: home.live, tool: 'select' }], pos: home.doc, free: 0.1 + i * 0.12, in: i * 0.12, out: NEVER, presses: [], picked: false, bow: i % 2 ? -1 : 1, away: false }
  })

  const run = {
    tracks,
    fills: tracks,
    types: [],
    pens: [],
    floods: [],
    snaps: [],
    crew,
    ticks: [],
    enter: C.enter,
    exit: C.exit,
    fade: C.fade,
    renderStart: NEVER,
    layersOff: NEVER,
    end: NEVER,
  }
  const used = new Map()
  const { types, pens, floods, snaps } = run
  holdFigures(0)
  let scanned = 0

  const render = (job, from) => {
    let f = from
    const mine = job.members.map((el) => byEl.get(el))
    for (const tr of mine) {
      tr.fillAt = Math.max(f, tr.start + tr.dur + 0.05)
      f = tr.fillAt + C.fillGap
      if (tr.typed) tr.typed.until = tr.fillAt + C.fill
    }
    job.container.fillAt = mine.length ? Math.min(...mine.map((tr) => tr.fillAt)) : from
    job.renderAt = job.container.fillAt
    const done = mine.length ? Math.max(...mine.map((tr) => tr.fillAt)) : from
    for (const fl of floods) if (byEl.has(fl.el) && job.members.includes(fl.el)) fl.out = byEl.get(fl.el).fillAt + 0.15
    for (const p of pens) if (job.members.includes(p.el)) p.out = byEl.get(p.el).fillAt
    if (job.tick) job.tick.at = done
    else {
      job.tick = { id: job.block.id, at: done }
      run.ticks.push(job.tick)
    }
    run.renderStart = Math.min(...jobs.map((j) => j.renderAt))
  }

  const selfDraw = (job, from) => {
    let k = 0
    for (const el of job.members) {
      const tr = byEl.get(el)
      if (tr.start !== NEVER) continue
      tr.start = from + k * C.selfGap
      tr.dur = C.self
      k++
    }
    return from + Math.max(0, k - 1) * C.selfGap + C.self
  }

  const perform = (job, c, a, t0) => {
    let t = t0
    const started = (el) => byEl.get(el).start <= t0
    const go = (pt, tool) => {
      const d = Math.hypot(pt.doc.x - c.pos.x, pt.doc.y - c.pos.y)
      if (d < 4) return
      const dur = clamp(C.move + d / C.moveDist, C.move, C.moveFar)
      c.segs.push({ kind: 'move', t0: t, t1: t + dur, tool, to: pt.live })
      t += dur
      c.pos = pt.doc
    }
    const hold = (pt, tool, dur, kind = 'hold') => {
      c.segs.push({ kind, t0: t, t1: t + dur, tool, to: pt.live })
      if (kind === 'press' || kind === 'sample') c.presses.push(t)
      t += dur
    }
    const drag = (pt, tool, dur) => {
      c.segs.push({ kind: 'drag', t0: t, t1: t + dur, tool, to: pt.live })
      t += dur
      c.pos = pt.doc
    }
    const frameIt = (el, tool) => {
      if (started(el)) return
      const tl = at(el, 0, 0)
      go(tl, tool)
      hold(tl, tool, C.press, 'press')
      Object.assign(byEl.get(el), { start: t, dur: C.drag })
      drag(at(el, 1, 1), tool, C.drag)
    }
    const typeOf = (el) => {
      const ty = measureType(el)
      if (!ty) return null
      locate(ty)
      ty.colour = c.colour
      ty.rest = C.rest
      ty.from = t
      ty.until = NEVER
      types.push(ty)
      return ty
    }
    const caretAt = (ty, k) => {
      const p = insertion(ty, k)
      return {
        doc: { x: p.x + 9 + window.scrollX, y: p.y + p.h * 0.55 + window.scrollY },
        live: () => {
          const q = insertion(ty, k)
          return { x: q.x + 9, y: q.y + q.h * 0.55 }
        },
      }
    }
    const typeRun = (ty) => {
      ty.at = []
      let x = t
      for (let i = 0; i < ty.chars.length; i++) {
        ty.at.push(x)
        x += C.typeChar + C.typeJitter * (2 * jitter(i + serial + types.length) - 1)
      }
      ty.t0 = t
      ty.end = x
      c.segs.push({
        kind: 'type',
        t0: t,
        t1: x,
        tool: 'type',
        to: (now) => {
          const q = insertion(ty, typedCount(ty, now))
          return { x: q.x + 9, y: q.y + q.h * 0.55 }
        },
      })
      t = x
      const tail = caretAt(ty, ty.chars.length)
      c.pos = tail.doc
      hold(tail, 'type', C.rest)
    }
    const act = {
      frame: () => frameIt(a.el, 'marquee'),
      typebox: () => {
        frameIt(a.el, 'type')
        const ty = typeOf(a.el)
        if (!ty) return
        byEl.get(a.el).typed = ty
        go(caretAt(ty, 0), 'type')
        typeRun(ty)
      },
      typeclick: () => {
        const ty = typeOf(a.el)
        if (!ty) return frameIt(a.el, 'marquee')
        const p = caretAt(ty, 0)
        go(p, 'type')
        hold(p, 'type', C.press, 'press')
        const tr = byEl.get(a.el)
        if (started(a.el)) tr.typed = ty
        else Object.assign(tr, { start: t, dur: 0.01, text: ty, typed: ty })
        typeRun(ty)
      },
      paint: () => {
        if (a.pick && !c.picked && pick) {
          go(pick, 'dropper')
          hold(pick, 'dropper', C.sample, 'sample')
          c.picked = true
        }
        frameIt(a.el, 'marquee')
        const pt = at(a.el, 0.5, 0.5)
        go(pt, 'bucket')
        hold(pt, 'bucket', C.press, 'press')
        floods.push({ el: a.el, colour: a.colour, alpha: a.alpha, t0: t, dur: C.flood, fx: 0.5, fy: 0.5, out: NEVER })
        hold(pt, 'bucket', C.flood)
      },
      pen: () => {
        const left = at(a.el, 0, 0.5)
        go(left, 'pen')
        const p = { el: a.el, colour: c.colour, a0: t, out: NEVER }
        if (!started(a.el)) Object.assign(byEl.get(a.el), { start: t, dur: 0, pen: true })
        hold(left, 'pen', C.anchor, 'press')
        p.d0 = t
        drag(at(a.el, 1, 0.5), 'pen', clamp(C.pen + a.el.offsetWidth / C.moveDist, C.pen, C.penFar))
        p.d1 = t
        p.a1 = t
        hold(at(a.el, 1, 0.5), 'pen', C.anchor, 'press')
        pens.push(p)
      },
      nudge: () => {
        const r = rectOf(a.el)
        const dx = r.left + r.width / 2 > W / 2 ? 14 : -14
        const from = at(a.el, 0.5, 0.5, dx, 10)
        const tr = byEl.get(a.el)
        go(from, 'move')
        Object.assign(tr, { start: Math.max(t0, t - C.self - 0.15), dur: C.self })
        hold(from, 'move', C.press, 'press')
        tr.nudge = { dx, dy: 10, t0: t, t1: t + C.nudge }
        drag(at(a.el, 0.5, 0.5), 'move', C.nudge)
        snaps.push({ el: a.el, t0: t, right: dx > 0 })
        hold(at(a.el, 0.5, 0.5), 'move', C.settle)
      },
    }

    const tr = byEl.get(a.el)
    const saved = { ...tr }
    const mark = { pos: c.pos, picked: c.picked, segs: c.segs.length, presses: c.presses.length, types: types.length, pens: pens.length, floods: floods.length, snaps: snaps.length }
    act[a.kind]()
    const arrive = c.segs.length > mark.segs ? c.segs[mark.segs].t1 : t0
    const rest = selfLater(job, a.el, arrive)
    if (Math.max(t, rest) + renderLen(job) <= total) return { end: t, arrive }
    for (const key of Object.keys(tr)) if (!(key in saved)) delete tr[key]
    Object.assign(tr, saved)
    c.pos = mark.pos
    c.picked = mark.picked
    c.segs.length = mark.segs
    c.presses.length = mark.presses
    types.length = mark.types
    pens.length = mark.pens
    floods.length = mark.floods
    snaps.length = mark.snaps
    return null
  }

  const selfLater = (job, skip, from) => {
    const k = job.members.filter((el) => el !== skip && byEl.get(el).start === NEVER).length
    return from + Math.max(0, k - 1) * C.selfGap + C.self
  }

  const visible = (el, min) => {
    const r = rectOf(el)
    return r.width > 0 && Math.min(r.bottom, H) - Math.max(r.top, 0) >= min && r.right > 0 && r.left < W
  }

  const options = (job, t) => {
    const fresh = job.state === 'idle'
    const out = job.cands.filter((a) => visible(a.el, 1) && (fresh || (a.kind !== 'typebox' && a.kind !== 'nudge' && a.kind !== 'frame')) && byEl.get(a.el).fillAt > t + 0.3)
    if (fresh) {
      const spare = job.members.find((el) => visible(el, 12) && !out.some((a) => a.el === el) && rectOf(el).width * rectOf(el).height >= 600)
      if (spare) out.push({ kind: 'frame', el: spare })
    }
    const rank = (x) => (used.get(x.kind) || 0) * 10 + PREFER.indexOf(x.kind)
    return out.sort((x, y) => rank(x) - rank(y))
  }

  const edge = (p, inside) => {
    if (!inside) return { x: clamp(p.x, -28, W + 28), y: clamp(p.y, -28, H + 28) }
    const d = [p.x, W - p.x, p.y, H - p.y]
    const k = d.indexOf(Math.min(...d))
    return [{ x: -28, y: p.y }, { x: W + 28, y: p.y }, { x: p.x, y: -28 }, { x: p.x, y: H + 28 }][k]
  }

  const onStage = (p) => p.x > -8 && p.x < W + 8 && p.y > -8 && p.y < H + 8

  const enter = (c, t) => {
    const p = cursorAt(c, t)
    if (onStage(p) && !c.away) return
    const e = edge(p, false)
    const pt = fixed(e.x, e.y)
    c.segs.push({ kind: 'hold', t0: t, t1: t, tool: p.tool, to: pt.live })
    c.pos = pt.doc
    c.away = false
  }

  const leave = (c, t) => {
    const p = cursorAt(c, t)
    const e = edge(p, onStage(p))
    const pt = fixed(e.x, e.y)
    c.segs.push({ kind: 'move', t0: t, t1: t + C.exit, tool: p.tool, to: pt.live })
    c.pos = pt.doc
    c.free = t + C.exit
    c.away = true
  }

  const claim = (c, t) => {
    for (const job of jobs) {
      if (job.state === 'claimed' || (job.state === 'self' && t > job.renderAt - 0.2)) continue
      if (!visible(job.block.el, 40)) continue
      for (const a of options(job, t)) {
        const before = { pos: c.pos, away: c.away, segs: c.segs.length }
        enter(c, t)
        const done = perform(job, c, a, t)
        if (!done) {
          c.pos = before.pos
          c.away = before.away
          c.segs.length = before.segs
          continue
        }
        used.set(a.kind, (used.get(a.kind) || 0) + 1)
        job.state = 'claimed'
        const selfEnd = selfDraw(job, done.arrive)
        render(job, Math.max(done.end, selfEnd) + 0.05)
        c.free = done.end
        c.idle = null
        return true
      }
    }
    return false
  }

  run.step = (t) => {
    if (run.closed) return
    if (t - scanned > 0.2) {
      scanned = t
      holdFigures(t)
    }
    for (const c of crew) {
      if (t < c.free) continue
      if (claim(c, t)) continue
      if (c.idle == null) c.idle = t
      if (!c.away && t - c.idle >= 0.35) leave(c, t)
    }
    for (const job of jobs) {
      if (job.state !== 'idle' || t < job.turn) continue
      job.state = 'self'
      render(job, selfDraw(job, t) + 0.05)
    }
    if (jobs.some((j) => j.state === 'idle') || crew.some((c) => t < c.free)) return
    if (jobs.some((j) => j.state === 'self' && t <= j.renderAt - 0.2 && visible(j.block.el, 40))) return
    run.closed = true
    for (const c of crew) {
      if (!c.away) leave(c, t)
      c.out = t
    }
    const last = Math.max(...run.ticks.map((k) => k.at))
    run.layersOff = last + 0.3
    run.end = Math.max(last + C.fill + 0.1, t + C.exit)
  }

  return run
}

function settle(el, value, after) {
  el.dataset.build = value
  delete el.dataset.gridWait
  setTimeout(() => {
    if (el.dataset.build === value) delete el.dataset.build
  }, after)
}

function ToolStrip({ stripRef, swatchRef }) {
  return (
    <div ref={stripRef} className="tool-strip">
      {TOOLS.map((tool) => (
        <i key={tool.key} data-tool={tool.key} title={tool.label}>
          <svg viewBox={tool.box} aria-hidden="true">
            {tool.fill && <path d={tool.fill} fill="currentColor" />}
            {tool.cut && <path d={tool.cut} fill="none" stroke="var(--page)" strokeWidth="1.2" strokeLinecap="round" />}
            {tool.line && <path d={tool.line} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />}
          </svg>
        </i>
      ))}
      <span className="tool-swatches">
        {SWATCHES.map((sw) => (
          <b key={sw.key} ref={sw.key === 'accent' ? swatchRef : undefined} data-swatch={sw.key} style={{ background: sw.colour }} />
        ))}
      </span>
    </div>
  )
}

function FirstRun({ path, onDone }) {
  const canvasRef = useRef(null)
  const coverRef = useRef(null)
  const stripRef = useRef(null)
  const swatchRef = useRef(null)
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(() => {
    const C = FIRST
    const canvas = canvasRef.current
    const s = stage(canvas)
    const cover = coverRef.current
    const strip = stripRef.current
    const items = [...strip.querySelectorAll('[data-tool]')]
    setBusy(true)
    beginRun()
    for (const b of blockList()) if (b.el.querySelector(GRID)) b.el.dataset.gridWait = ''
    const openTools = () => {
      showLayers(true)
      strip.dataset.open = ''
    }
    const closeTools = () => {
      showLayers(false)
      delete strip.dataset.open
    }
    const layersIn = setTimeout(openTools, 100)
    const born = performance.now()
    let run = null
    let origin = 0
    let raf = 0
    let introDone = false
    let layersOff = false
    let skipped = false
    let skipTimer = 0
    let lit = ''
    const filled = new Set()
    const ticked = new Set()

    const light = (tools) => {
      const key = [...tools].sort().join()
      if (key === lit) return
      lit = key
      for (const el of items) {
        if (tools.has(el.dataset.tool)) el.dataset.on = ''
        else delete el.dataset.on
      }
    }

    const finish = () => {
      cancelAnimationFrame(raf)
      doneRef.current()
    }

    const release = () => document.querySelectorAll('[data-grid-wait]').forEach((el) => delete el.dataset.gridWait)

    const intro = (now) => {
      if (introDone) return
      introDone = true
      cover.style.pointerEvents = 'none'
      startIntro(now, 'first')
    }

    const skip = () => {
      if (skipped) return
      skipped = true
      cancelAnimationFrame(raf)
      canvas.style.transition = `opacity ${C.skip * 1000}ms ease-out`
      canvas.style.opacity = '0'
      cover.style.pointerEvents = 'none'
      if (!run) document.querySelectorAll('[data-build="wait"]').forEach((el) => settle(el, 'fill-skip', C.skip * 1000 + 600))
      intro(performance.now())
      if (run) {
        for (const tr of run.fills) {
          if (filled.has(tr.id) || !tr.el.isConnected) continue
          filled.add(tr.id)
          settle(tr.el, 'fill-skip', C.skip * 1000 + 600)
        }
      }
      markBuilt(blockList().map((b) => b.id))
      release()
      light(new Set())
      closeTools()
      skipTimer = setTimeout(() => doneRef.current(), C.skip * 1000 + 40)
    }

    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      try {
        advance(now)
      } catch {
        skip()
      }
    }

    const advance = (now) => {
      const tp = (now - born) / 1000
      if (!run) {
        if (!(isReady(path) && (fontsReady() || tp >= C.fontWait))) {
          if (tp >= C.giveUp) finish()
          return
        }
        run = direct(s, C, swatchRef.current)
        origin = now
      }
      const t = (now - origin) / 1000
      run.step(t)
      for (const f of run.floods) {
        if (f.freed || t < f.t0) continue
        f.freed = true
        delete f.el.dataset.gridWait
      }
      paint(s, run, t)
      if (!layersOff) light(run.inUse)
      if (t >= run.renderStart) intro(now)
      for (const tr of run.fills) {
        if (filled.has(tr.id) || t < tr.fillAt) continue
        filled.add(tr.id)
        if (tr.el.isConnected) settle(tr.el, 'fill', C.fill * 1000 + 1300)
      }
      const due = run.ticks.filter((k) => !ticked.has(k.id) && t >= k.at).map((k) => k.id)
      if (due.length) {
        due.forEach((id) => ticked.add(id))
        markBuilt(due)
      }
      if (!layersOff && t >= run.layersOff) {
        layersOff = true
        light(new Set())
        closeTools()
      }
      if (t >= run.end) finish()
    }
    raf = requestAnimationFrame(frame)

    const opts = { capture: true, passive: true }
    const events = ['pointerdown', 'keydown']
    events.forEach((e) => window.addEventListener(e, skip, opts))

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(skipTimer)
      clearTimeout(layersIn)
      events.forEach((e) => window.removeEventListener(e, skip, opts))
      showLayers(false)
      setBusy(false)
      s.dispose()
      if (run) run.fills.forEach((tr) => unwait(tr.el))
      release()
    }
  }, [path])

  return (
    <div aria-hidden="true">
      <div ref={coverRef} className="loader-cover" />
      <ToolStrip stripRef={stripRef} swatchRef={swatchRef} />
      <canvas ref={canvasRef} className="loader-marks" />
    </div>
  )
}

function RouteRun({ ids, after, onDone }) {
  const canvasRef = useRef(null)
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(() => {
    const C = ROUTE
    const s = stage(canvasRef.current)
    const tracks = []
    for (const id of ids) {
      const b = blockById(id)
      if (!b) continue
      if (onScreen(b.el.getBoundingClientRect(), s.W, s.H)) {
        b.el.dataset.build = 'wait'
        if (b.el.matches(GRID) || b.el.querySelector(GRID)) b.el.dataset.gridWait = ''
        tracks.push({ id, el: b.el, name: b.name })
      } else unwait(b.el)
    }
    const n = tracks.length
    const g1 = n > 1 ? Math.min(C.selfGap, C.selfSpread / (n - 1)) : 0
    const g2 = n > 1 ? Math.min(C.fillGap, C.fillSpread / (n - 1)) : 0
    tracks.forEach((tr, k) => {
      tr.start = k * g1
      tr.dur = C.self
      tr.fillAt = C.fillAt + k * g2
    })
    const run = { tracks, types: [], pens: [], floods: [], snaps: [], crew: [], fade: C.fade }
    const end = (n ? tracks[n - 1].fillAt : 0) + C.fill + 0.05
    const filled = new Set()
    let born = 0
    let raf = 0
    let live = true

    const frame = (now) => {
      if (!born) born = now
      const t = (now - born) / 1000
      paint(s, run, t)
      for (const tr of tracks) {
        if (filled.has(tr.id) || t < tr.fillAt) continue
        filled.add(tr.id)
        if (tr.el.isConnected) settle(tr.el, 'fill-quick', C.fill * 1000 + 1300)
      }
      if (t >= end) {
        s.begin()
        doneRef.current()
        return
      }
      raf = requestAnimationFrame(frame)
    }
    Promise.resolve(after)
      .catch(() => {})
      .then(() => {
        if (live) raf = requestAnimationFrame(frame)
      })

    return () => {
      live = false
      cancelAnimationFrame(raf)
      s.dispose()
      tracks.forEach((tr) => unwait(tr.el))
    }
  }, [ids, after])

  return <canvas ref={canvasRef} aria-hidden="true" className="loader-marks" />
}
