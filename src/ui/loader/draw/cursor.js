import { cubicOut, smoothstep } from '../../../lib/motion.js'
import { ACCENT, NAME_FONT, PAGE } from '../constants.js'
import { cursorAt } from '../cursorPath.js'
import { TOOLS } from '../tools.js'

const glyphs = new Map()

function glyphOf(key) {
  if (!glyphs.has(key)) glyphs.set(key, buildGlyph(TOOLS.find((tool) => tool.key === key) || TOOLS[0]))
  return glyphs.get(key)
}

function buildGlyph(tool) {
  return {
    hot: tool.hot,
    fill: tool.fill ? new Path2D(tool.fill) : null,
    line: tool.line ? new Path2D(tool.line) : null,
    cut: tool.cut ? new Path2D(tool.cut) : null,
  }
}

function drawGlyph(context, key, x, y, colour, scale) {
  const glyph = glyphOf(key)
  context.save()
  context.translate(x, y)
  context.scale(scale, scale)
  context.translate(-glyph.hot[0], -glyph.hot[1])
  context.lineJoin = 'round'
  context.lineCap = 'round'
  if (glyph.fill) {
    context.lineWidth = 2.5
    context.strokeStyle = PAGE
    context.stroke(glyph.fill)
    context.fillStyle = colour
    context.fill(glyph.fill)
  }
  if (glyph.cut) {
    context.lineWidth = 1.2
    context.strokeStyle = PAGE
    context.stroke(glyph.cut)
  }
  if (glyph.line) {
    context.lineWidth = 4
    context.strokeStyle = PAGE
    context.stroke(glyph.line)
    context.lineWidth = 1.5
    context.strokeStyle = colour
    context.stroke(glyph.line)
  }
  context.restore()
}

function drawName(context, cursor, x, y) {
  context.font = NAME_FONT
  context.textBaseline = 'middle'
  const width = Math.ceil(context.measureText(cursor.name).width) + 10
  const left = Math.round(x + 14)
  const top = Math.round(y + 20)
  context.fillStyle = cursor.colour
  context.fillRect(left, top, width, 16)
  context.fillStyle = PAGE
  context.fillText(cursor.name, left + 5, top + 8.5)
}

function drawPressRipples(context, cursor, point, alpha, t) {
  for (const at of cursor.presses) {
    const progress = (t - at) / 0.4
    if (progress < 0 || progress > 1) continue
    const pressed = cursor.segs.find((segment) => segment.t0 === at)
    const origin = pressed ? pressed.to(t) : point
    context.globalAlpha = alpha * (1 - progress) * 0.6
    context.strokeStyle = cursor.colour
    context.lineWidth = 1.5
    context.beginPath()
    context.arc(origin.x, origin.y, 4 + 14 * cubicOut(progress), 0, Math.PI * 2)
    context.stroke()
  }
}

function drawSampleRing(context, point, alpha, t) {
  context.globalAlpha = alpha * smoothstep(point.segment.t0, point.segment.t0 + 0.12, t)
  context.lineWidth = 6
  context.strokeStyle = PAGE
  context.beginPath()
  context.arc(point.x, point.y, 12, 0, Math.PI * 2)
  context.stroke()
  context.lineWidth = 4
  context.strokeStyle = ACCENT
  context.stroke()
}

function isWorking(cursor, t) {
  if (t < cursor.in || t >= cursor.out) return false
  return !(cursor.away && t >= cursor.free)
}

function glyphScale(kind) {
  if (kind === 'press' || kind === 'sample') return 0.88
  return 1
}

export function drawCrew(context, run, t) {
  const inUse = new Set()
  for (const cursor of run.crew) {
    const alpha = smoothstep(cursor.in, cursor.in + run.enter, t) * (1 - smoothstep(cursor.out, cursor.out + run.exit, t))
    if (alpha <= 0.003) continue
    const point = cursorAt(cursor, t)
    if (isWorking(cursor, t)) inUse.add(point.tool)
    drawPressRipples(context, cursor, point, alpha, t)
    if (point.kind === 'sample') drawSampleRing(context, point, alpha, t)
    context.globalAlpha = alpha
    drawGlyph(context, point.tool, point.x, point.y, cursor.colour, glyphScale(point.kind))
    drawName(context, cursor, point.x, point.y)
  }
  return inUse
}
