import { cubicInOut, cubicOut, fit, smoothstep } from '../../../lib/motion.js'
import { CREW } from '../../loader/constants.js'
import { drawCrew } from '../../loader/draw/cursor.js'
import { drawFrame } from '../../loader/draw/marks.js'
import { clipTo, lerpRect, paintBackdrop, paintSurface, PAGE, play } from '../scene.js'
import { paintBlocks, setBlocks } from './blocks.js'

const HAND = CREW[1]
const INSET = 36
const OPEN = { press: 0.06, dragged: 0.4, moved: 0.45, fill: 0.47, filled: 0.58, set: 0.55, setEnd: 0.85, leave: 0.58, unmark: 0.82, reveal: 0.85, end: 0.92 }
const CLOSE = { hide: 0.05, unset: 0.05, unsetEnd: 0.2, select: 0.16, marked: 0.2, drag: 0.22, dragged: 0.46, deleted: 0.54, leave: 0.42, end: 0.56 }
const MOTION = { enter: 0.08, exit: 0.14 }

function cornerOf(rect, height) {
  return { x: rect.right, y: Math.min(rect.bottom, height - 24) }
}

function frameOf(rect, stage) {
  return { x: rect.left, y: rect.top, w: rect.width, h: rect.height, dw: stage.dims.width, dh: stage.dims.height, name: stage.label }
}

function handFor(segments, presses, out) {
  return { ...HAND, in: 0, out, away: false, free: 0, bow: 0.6, presses, segs: segments }
}

function paintFill(context, rect, point, progress) {
  if (progress <= 0) return
  const reach = Math.hypot(Math.max(point.x - rect.left, rect.right - point.x), Math.max(point.y - rect.top, rect.bottom - point.y))
  context.save()
  clipTo(context, rect)
  context.fillStyle = PAGE
  context.beginPath()
  context.arc(point.x, point.y, Math.max(0.1, reach * cubicOut(progress)), 0, Math.PI * 2)
  context.fill()
  context.restore()
}

function openRun(stage) {
  const { from, to, scene } = stage
  const frameAt = (t) => lerpRect(from, to, cubicInOut(fit(t, OPEN.press, OPEN.dragged)))
  const fillPoint = { x: to.right - INSET, y: Math.min(to.bottom, scene.height) - INSET }
  const segments = [
    { kind: 'press', t0: 0, t1: OPEN.press, tool: 'marquee', to: () => cornerOf(from, scene.height) },
    { kind: 'hold', t0: OPEN.press, t1: OPEN.dragged, tool: 'marquee', to: (t) => cornerOf(frameAt(t), scene.height) },
    { kind: 'move', t0: OPEN.dragged, t1: OPEN.moved, tool: 'bucket', to: () => fillPoint },
    { kind: 'press', t0: OPEN.moved, t1: OPEN.fill, tool: 'bucket', to: () => fillPoint },
  ]
  return { frameAt, fillPoint, blocks: null, run: { ...MOTION, crew: [handFor(segments, [0, OPEN.moved], OPEN.leave)] } }
}

function drawOpen(stage, plan, t) {
  const { scene } = stage
  const { context } = scene
  const frame = plan.frameAt(t)
  paintBackdrop(scene, cubicOut(fit(t, 0, OPEN.dragged)))
  paintFill(context, frame, plan.fillPoint, fit(t, OPEN.fill, OPEN.filled))
  plan.blocks ||= setBlocks(stage, OPEN.set, OPEN.setEnd, false)
  paintBlocks(context, plan.blocks, t)
  const marks = smoothstep(0, OPEN.press, t) * (1 - smoothstep(OPEN.unmark, OPEN.end, t))
  drawFrame(context, frameOf(frame, stage), marks, t, scene.width, [])
  drawCrew(context, plan.run, t)
  context.globalAlpha = 1
  stage.reveal(smoothstep(OPEN.reveal, OPEN.end, t))
}

function closeRun(stage) {
  const { from, to, scene } = stage
  const frameAt = (t) => lerpRect(to, from, cubicInOut(fit(t, CLOSE.drag, CLOSE.dragged)))
  const segments = [
    { kind: 'press', t0: 0, t1: CLOSE.drag, tool: 'select', to: () => cornerOf(to, scene.height) },
    { kind: 'hold', t0: CLOSE.drag, t1: CLOSE.dragged, tool: 'select', to: (t) => cornerOf(frameAt(t), scene.height) },
  ]
  const blocks = setBlocks(stage, CLOSE.unset, CLOSE.unsetEnd, true)
  return { frameAt, blocks, run: { ...MOTION, crew: [handFor(segments, [CLOSE.select], CLOSE.leave)] } }
}

function drawClose(stage, plan, t) {
  const { scene } = stage
  const { context } = scene
  const frame = plan.frameAt(t)
  const kept = 1 - smoothstep(CLOSE.dragged, CLOSE.deleted, t)
  paintBackdrop(scene, 1 - smoothstep(CLOSE.marked, CLOSE.end, t))
  paintSurface(scene, frame, kept)
  paintBlocks(context, plan.blocks, t)
  drawFrame(context, frameOf(frame, stage), smoothstep(CLOSE.select, CLOSE.marked, t) * kept, t, scene.width, [])
  drawCrew(context, plan.run, t)
  context.globalAlpha = 1
  const handed = 1 - smoothstep(CLOSE.select, CLOSE.marked, t)
  stage.revealEach({ frame: handed, label: handed, content: 1 - smoothstep(0, CLOSE.hide, t), aside: 1 - smoothstep(CLOSE.unset, CLOSE.unsetEnd, t) })
}

function open(stage) {
  const plan = openRun(stage)
  return play(stage, OPEN.end, (t) => drawOpen(stage, plan, t))
}

function close(stage) {
  const plan = closeRun(stage)
  return play(stage, CLOSE.end, (t) => drawClose(stage, plan, t))
}

export const toolsTransition = { key: 'tools', name: 'Drawn by the design tools', open, close }
