import { clamp, cubicInOut, cubicOut, fit, smoothstep } from '../../../lib/motion.js'
import { ACCENT, INK, MONO, PAGE } from '../constants.js'
import { isNear, notchCorners, notchStep, rectOf } from '../geometry.js'

const TAG_HEIGHT = 18

export function drawGuide(context, vertical, at, from, to, alpha) {
  if (alpha <= 0.003 || to - from < 1) return
  context.globalAlpha = alpha
  context.strokeStyle = ACCENT
  context.lineWidth = 1
  context.beginPath()
  const position = Math.round(at) + 0.5
  if (vertical) {
    context.moveTo(position, from)
    context.lineTo(position, to)
  } else {
    context.moveTo(from, position)
    context.lineTo(to, position)
  }
  for (const end of [from, to]) {
    const [cx, cy] = vertical ? [position, end] : [end, position]
    context.moveTo(cx - 3, cy - 3)
    context.lineTo(cx + 3, cy + 3)
    context.moveTo(cx + 3, cy - 3)
    context.lineTo(cx - 3, cy + 3)
  }
  context.stroke()
}

export function drawFrame(context, frame, alpha, t, width, placed) {
  if (alpha <= 0.003 || frame.w < 1 || frame.h < 1) return
  context.globalAlpha = alpha
  context.lineWidth = 1
  context.strokeStyle = ACCENT
  context.setLineDash([4, 4])
  context.lineDashOffset = -t * 16
  context.strokeRect(Math.round(frame.x) + 0.5, Math.round(frame.y) + 0.5, Math.max(0, Math.round(frame.w) - 1), Math.max(0, Math.round(frame.h) - 1))
  context.setLineDash([])
  drawCorners(context, frame)
  drawTag(context, frame, `${Math.round(frame.dw)} × ${Math.round(frame.dh)}`, width, placed)
}

function drawCorners(context, frame) {
  const corners = [
    [frame.x, frame.y],
    [frame.x + frame.w, frame.y],
    [frame.x, frame.y + frame.h],
    [frame.x + frame.w, frame.y + frame.h],
  ]
  for (const [px, py] of corners) {
    const x = Math.round(px) - 3
    const y = Math.round(py) - 3
    context.fillStyle = PAGE
    context.fillRect(x, y, 7, 7)
    context.strokeStyle = ACCENT
    context.strokeRect(x + 0.5, y + 0.5, 6, 6)
  }
}

function drawTag(context, frame, dims, width, placed) {
  context.font = MONO
  context.textBaseline = 'middle'
  const nameWidth = context.measureText(frame.name).width
  const dimsWidth = context.measureText(dims).width
  const tagWidth = Math.ceil(20 + nameWidth + 10 + dimsWidth + 6)
  const [x, y] = pickTagSpot(tagSpots(frame, tagWidth, width), tagWidth, placed)
  placed.push({ x, y, w: tagWidth, h: TAG_HEIGHT })
  context.fillStyle = INK
  context.fillRect(x, y, tagWidth, TAG_HEIGHT)
  context.fillStyle = ACCENT
  context.fillRect(x + 6, y + 6, 6, 6)
  context.fillStyle = PAGE
  context.fillText(frame.name, x + 20, y + TAG_HEIGHT / 2 + 0.5)
  const alpha = context.globalAlpha
  context.globalAlpha = alpha * 0.85
  context.fillText(dims, x + 30 + nameWidth, y + TAG_HEIGHT / 2 + 0.5)
  context.globalAlpha = alpha
}

function tagSpots(frame, tagWidth, width) {
  const { x, y } = frame
  const spots = [
    [x - 1, y - TAG_HEIGHT - 4],
    [x + 8, y + 8],
    [x + frame.w - tagWidth + 1, y - TAG_HEIGHT - 4],
    [x + frame.w - tagWidth - 8, y + 8],
    [x + 8, y + 8 + TAG_HEIGHT + 4],
  ]
  return spots.map(([sx, sy]) => [clamp(Math.round(sx), 4, Math.max(4, width - tagWidth - 4)), Math.round(sy)])
}

function pickTagSpot(spots, tagWidth, placed) {
  const free = spots.find((spot) => isTagSpotFree(spot, tagWidth, placed))
  if (free) return free
  return spots.find(([, sy]) => sy >= 4) || spots[1]
}

function isTagSpotFree([sx, sy], tagWidth, placed) {
  if (sy < 4) return false
  return !placed.some((tag) => sx < tag.x + tag.w + 4 && sx + tagWidth + 4 > tag.x && sy < tag.y + tag.h + 2 && sy + TAG_HEIGHT + 2 > tag.y)
}

function outline(context, rect, step) {
  if (!step) return context.rect(rect.left, rect.top, rect.width, rect.height)
  const [first, ...rest] = notchCorners(rect, step)
  context.moveTo(first[0], first[1])
  for (const [x, y] of rest) context.lineTo(x, y)
  context.closePath()
}

export function drawFlood(context, flood, t, height) {
  if (t < flood.t0 || !flood.el.isConnected) return
  const alpha = flood.alpha * (1 - smoothstep(flood.out, flood.out + 0.35, t))
  if (alpha <= 0.003) return
  const rect = rectOf(flood.el)
  if (!isNear(rect, height)) return
  const cx = rect.left + rect.width * flood.fx
  const cy = rect.top + rect.height * flood.fy
  const reach = Math.hypot(Math.max(cx - rect.left, rect.right - cx), Math.max(cy - rect.top, rect.bottom - cy))
  context.save()
  context.beginPath()
  flood.step ??= notchStep(flood.el)
  outline(context, rect, flood.step)
  context.clip()
  context.globalAlpha = alpha
  context.fillStyle = flood.colour
  context.beginPath()
  context.arc(cx, cy, Math.max(0.1, reach * cubicOut(fit(t, flood.t0, flood.t0 + flood.dur))), 0, Math.PI * 2)
  context.fill()
  context.restore()
}

function drawAnchor(context, x, y, colour, t, at, fade) {
  if (t < at) return
  const on = smoothstep(at, at + 0.08, t) * fade
  const handle = (1 - smoothstep(at + 0.3, at + 0.45, t)) * on
  if (handle > 0.003) drawHandles(context, x, y, colour, t, at, handle)
  context.globalAlpha = on
  context.fillStyle = handle > 0.5 ? colour : PAGE
  context.fillRect(Math.round(x) - 3, Math.round(y) - 3, 7, 7)
  context.strokeStyle = colour
  context.lineWidth = 1
  context.strokeRect(Math.round(x) - 2.5, Math.round(y) - 2.5, 6, 6)
}

function drawHandles(context, x, y, colour, t, at, alpha) {
  const length = 18 * cubicOut(fit(t, at, at + 0.2))
  context.globalAlpha = alpha
  context.strokeStyle = colour
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(x - length, y + 0.5)
  context.lineTo(x + length, y + 0.5)
  context.stroke()
  for (const hx of [x - length, x + length]) {
    context.beginPath()
    context.arc(hx, y + 0.5, 2.5, 0, Math.PI * 2)
    context.fillStyle = PAGE
    context.fill()
    context.stroke()
  }
}

export function drawPen(context, pen, t, height) {
  if (t < pen.a0 || !pen.el.isConnected) return
  const fade = 1 - smoothstep(pen.out, pen.out + 0.35, t)
  if (fade <= 0.003) return
  const rect = rectOf(pen.el)
  if (!isNear(rect, height)) return
  const y = Math.round(rect.top + rect.height / 2)
  const x0 = rect.left
  const x1 = rect.right
  if (t >= pen.d0) drawPenStroke(context, pen, x0, x1, y, fade, t)
  drawAnchor(context, x0, y, pen.colour, t, pen.a0, fade)
  drawAnchor(context, x1, y, pen.colour, t, pen.a1, fade)
}

function drawPenStroke(context, pen, x0, x1, y, alpha, t) {
  const xEnd = x0 + (x1 - x0) * cubicInOut(fit(t, pen.d0, pen.d1))
  context.globalAlpha = alpha
  context.strokeStyle = pen.colour
  context.lineWidth = 1.5
  context.beginPath()
  context.moveTo(x0, y + 0.5)
  context.lineTo(xEnd, y + 0.5)
  context.stroke()
}

export function drawSnap(context, snap, t, width, height) {
  const alpha = smoothstep(snap.t0 - 0.12, snap.t0, t) * (1 - smoothstep(snap.t0 + 0.35, snap.t0 + 0.6, t))
  if (alpha <= 0.003 || !snap.el.isConnected) return
  const rect = rectOf(snap.el)
  if (!isNear(rect, height)) return
  const x = snap.right ? rect.right : rect.left
  drawGuide(context, true, x, 0, height, alpha)
  drawGuide(context, false, rect.top, 0, width, alpha * 0.8)
}
