import { clamp, cubicInOut, fit, smoothstep } from '../../../lib/motion.js'
import { isNear, rectOf } from '../geometry.js'
import { clearStage } from '../stage.js'
import { insertionPoint, locateType, typedCount } from '../text.js'
import { drawCrew } from './cursor.js'
import { drawFlood, drawFrame, drawGuide, drawPen, drawSnap } from './marks.js'
import { drawTyping } from './typing.js'

export function paint(stage, run, t) {
  const { context, width, height } = stage
  clearStage(stage)
  locateTypes(run, t, height)
  const rects = collectRects(run, t, height)
  for (const flood of run.floods) drawFlood(context, flood, t, height)
  drawAlignmentGuides(context, run, rects, t, stage)
  drawFrames(context, run, rects, t, width)
  for (const pen of run.pens) drawPen(context, pen, t, height)
  for (const typing of run.types) drawTyping(context, typing, t)
  for (const snap of run.snaps) drawSnap(context, snap, t, width, height)
  run.inUse = drawCrew(context, run, t)
  context.globalAlpha = 1
}

function locateTypes(run, t, height) {
  for (const typing of run.types) {
    typing.on = typing.el.isConnected && t >= typing.from && t <= typing.until + 0.2
    if (!typing.on) continue
    if (t <= typing.end + typing.rest || isNear(typing.el.getBoundingClientRect(), height, 200)) locateType(typing)
  }
}

function collectRects(run, t, height) {
  const rects = new Map()
  for (const track of run.tracks) {
    if (t < track.start || t > track.fillAt + run.fade || !track.el.isConnected) continue
    const rect = rectOf(track.el)
    if (isNear(rect, height)) rects.set(track.id, rect)
  }
  return rects
}

function frameOf(track, rect, t) {
  const progress = track.text ? 1 : cubicInOut(fit(t, track.start, track.start + track.dur))
  let x = rect.left
  let y = rect.top
  let width = rect.width * progress
  const height = rect.height * progress
  if (track.text && track.text.live) width = typedWidth(track.text, rect, t)
  if (track.nudge) {
    const remaining = 1 - cubicInOut(fit(t, track.nudge.t0, track.nudge.t1))
    x += track.nudge.dx * remaining
    y += track.nudge.dy * remaining
  }
  const dw = track.text ? width : rect.width * progress
  return { x, y, w: width, h: height, dw, dh: rect.height * progress, name: track.name }
}

function typedWidth(typing, rect, t) {
  const count = typedCount(typing, t)
  const reach = count ? insertionPoint(typing, count).x - rect.left : 2
  const full = smoothstep(typing.end, typing.end + 0.25, t)
  return clamp(reach + (rect.width - reach) * full, 2, rect.width)
}

function drawAlignmentGuides(context, run, rects, t, stage) {
  for (const track of run.tracks) {
    const rect = rects.get(track.id)
    if (!rect || track.pen) continue
    const end = track.start + track.dur
    const out = 1 - smoothstep(end, end + 0.35, t)
    if (out <= 0) continue
    const frame = frameOf(track, rect, t)
    const appear = smoothstep(track.start, track.start + 0.1, t)
    for (const other of run.tracks) {
      const otherRect = other === track ? null : rects.get(other.id)
      if (!otherRect || other.pen) continue
      drawSharedEdges(context, { rect, frame, otherRect, appear, out }, stage)
    }
  }
}

function drawSharedEdges(context, pair, stage) {
  const { rect, frame, otherRect, appear, out } = pair
  const right = frame.x + frame.w
  const bottom = frame.y + frame.h
  const edges = [
    [true, rect.left, null],
    [true, rect.right, right],
    [false, rect.top, null],
    [false, rect.bottom, bottom],
  ]
  for (const [vertical, edge, moving] of edges) {
    const hits = vertical ? [otherRect.left, otherRect.right] : [otherRect.top, otherRect.bottom]
    if (!hits.some((hit) => Math.abs(hit - edge) < 1.5)) continue
    const close = moving == null ? appear : 1 - clamp(Math.abs(moving - edge) / 40)
    const [from, to] = guideSpan(vertical, frame, otherRect, stage)
    drawGuide(context, vertical, edge, from, to, 0.9 * close * out)
  }
}

function guideSpan(vertical, frame, otherRect, stage) {
  const right = frame.x + frame.w
  const bottom = frame.y + frame.h
  if (vertical) return [Math.max(0, Math.min(frame.y, otherRect.top)), Math.min(stage.height, Math.max(bottom, otherRect.bottom))]
  return [Math.max(0, Math.min(frame.x, otherRect.left)), Math.min(stage.width, Math.max(right, otherRect.right))]
}

function drawFrames(context, run, rects, t, width) {
  const placed = []
  for (const track of [...run.tracks].sort((first, second) => first.start - second.start)) {
    const rect = rects.get(track.id)
    if (!rect || track.pen) continue
    const alpha = smoothstep(track.start, track.start + 0.08, t) * (1 - smoothstep(track.fillAt, track.fillAt + run.fade, t))
    drawFrame(context, frameOf(track, rect, t), alpha, t, width, placed)
  }
}
