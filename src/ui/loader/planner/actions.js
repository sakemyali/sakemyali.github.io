import { clamp } from '../../../lib/motion.js'
import { NEVER } from '../constants.js'
import { anchorOn, rectOf } from '../geometry.js'
import { caretTip, locateType, measureType, typedCount } from '../text.js'
import { renderLength, selfDrawLater } from './schedule.js'

function pseudoRandom(seed) {
  const x = Math.sin(seed * 78.233 + 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function hasStarted(actor, el) {
  return actor.plan.byEl.get(el).start <= actor.start
}

function moveTo(actor, point, tool) {
  const { cursor, plan } = actor
  const { config } = plan
  const distance = Math.hypot(point.doc.x - cursor.pos.x, point.doc.y - cursor.pos.y)
  if (distance < 4) return
  const duration = clamp(config.move + distance / config.moveDist, config.move, config.moveFar)
  cursor.segs.push({ kind: 'move', t0: actor.time, t1: actor.time + duration, tool, to: point.live })
  actor.time += duration
  cursor.pos = point.doc
}

function holdAt(actor, point, tool, duration, kind = 'hold') {
  const { cursor } = actor
  cursor.segs.push({ kind, t0: actor.time, t1: actor.time + duration, tool, to: point.live })
  if (kind === 'press' || kind === 'sample') cursor.presses.push(actor.time)
  actor.time += duration
}

function dragTo(actor, point, tool, duration) {
  actor.cursor.segs.push({ kind: 'drag', t0: actor.time, t1: actor.time + duration, tool, to: point.live })
  actor.time += duration
  actor.cursor.pos = point.doc
}

function frameElement(actor, el, tool) {
  if (hasStarted(actor, el)) return
  const { config } = actor.plan
  const topLeft = anchorOn(el, 0, 0)
  moveTo(actor, topLeft, tool)
  holdAt(actor, topLeft, tool, config.press, 'press')
  Object.assign(actor.plan.byEl.get(el), { start: actor.time, dur: config.drag })
  dragTo(actor, anchorOn(el, 1, 1), tool, config.drag)
}

function startTyping(actor, el) {
  const typing = measureType(el)
  if (!typing) return null
  locateType(typing)
  typing.colour = actor.cursor.colour
  typing.rest = actor.plan.config.rest
  typing.from = actor.time
  typing.until = NEVER
  actor.plan.run.types.push(typing)
  return typing
}

function caretPoint(typing, index) {
  const tip = caretTip(typing, index)
  return { doc: { x: tip.x + window.scrollX, y: tip.y + window.scrollY }, live: () => caretTip(typing, index) }
}

function typeText(actor, typing) {
  const { plan, cursor } = actor
  const { config } = plan
  const seed = plan.tracks.length + plan.run.types.length
  typing.at = []
  let time = actor.time
  for (let i = 0; i < typing.chars.length; i++) {
    typing.at.push(time)
    time += config.typeChar + config.typeJitter * (2 * pseudoRandom(i + seed) - 1)
  }
  typing.t0 = actor.time
  typing.end = time
  cursor.segs.push({ kind: 'type', t0: actor.time, t1: time, tool: 'type', to: (now) => caretTip(typing, typedCount(typing, now)) })
  actor.time = time
  const tail = caretPoint(typing, typing.chars.length)
  cursor.pos = tail.doc
  holdAt(actor, tail, 'type', config.rest)
}

function actFrame(actor, candidate) {
  frameElement(actor, candidate.el, 'marquee')
}

function actTypeBox(actor, candidate) {
  frameElement(actor, candidate.el, 'type')
  const typing = startTyping(actor, candidate.el)
  if (!typing) return
  actor.plan.byEl.get(candidate.el).typed = typing
  moveTo(actor, caretPoint(typing, 0), 'type')
  typeText(actor, typing)
}

function actTypeClick(actor, candidate) {
  const typing = startTyping(actor, candidate.el)
  if (!typing) {
    frameElement(actor, candidate.el, 'marquee')
    return
  }
  const caret = caretPoint(typing, 0)
  moveTo(actor, caret, 'type')
  holdAt(actor, caret, 'type', actor.plan.config.press, 'press')
  const track = actor.plan.byEl.get(candidate.el)
  if (hasStarted(actor, candidate.el)) track.typed = typing
  else Object.assign(track, { start: actor.time, dur: 0.01, text: typing, typed: typing })
  typeText(actor, typing)
}

function actPaint(actor, candidate) {
  const { plan, cursor } = actor
  const { config } = plan
  if (candidate.pick && !cursor.picked && plan.pick) {
    moveTo(actor, plan.pick, 'dropper')
    holdAt(actor, plan.pick, 'dropper', config.sample, 'sample')
    cursor.picked = true
  }
  frameElement(actor, candidate.el, 'marquee')
  const centre = anchorOn(candidate.el, 0.5, 0.5)
  moveTo(actor, centre, 'bucket')
  holdAt(actor, centre, 'bucket', config.press, 'press')
  plan.run.floods.push({ el: candidate.el, colour: candidate.colour, alpha: candidate.alpha, t0: actor.time, dur: config.flood, fx: 0.5, fy: 0.5, out: NEVER })
  holdAt(actor, centre, 'bucket', config.flood)
}

function actPen(actor, candidate) {
  const { plan, cursor } = actor
  const { config } = plan
  const el = candidate.el
  const left = anchorOn(el, 0, 0.5)
  moveTo(actor, left, 'pen')
  const pen = { el, colour: cursor.colour, a0: actor.time, out: NEVER }
  if (!hasStarted(actor, el)) Object.assign(plan.byEl.get(el), { start: actor.time, dur: 0, pen: true })
  holdAt(actor, left, 'pen', config.anchor, 'press')
  pen.d0 = actor.time
  dragTo(actor, anchorOn(el, 1, 0.5), 'pen', clamp(config.pen + el.offsetWidth / config.moveDist, config.pen, config.penFar))
  pen.d1 = actor.time
  pen.a1 = actor.time
  holdAt(actor, anchorOn(el, 1, 0.5), 'pen', config.anchor, 'press')
  plan.run.pens.push(pen)
}

function actNudge(actor, candidate) {
  const { plan } = actor
  const { config } = plan
  const el = candidate.el
  const rect = rectOf(el)
  const dx = rect.left + rect.width / 2 > plan.width / 2 ? 14 : -14
  const from = anchorOn(el, 0.5, 0.5, dx, 10)
  const track = plan.byEl.get(el)
  moveTo(actor, from, 'move')
  Object.assign(track, { start: Math.max(actor.start, actor.time - config.self - 0.15), dur: config.self })
  holdAt(actor, from, 'move', config.press, 'press')
  track.nudge = { dx, dy: 10, t0: actor.time, t1: actor.time + config.nudge }
  dragTo(actor, anchorOn(el, 0.5, 0.5), 'move', config.nudge)
  plan.run.snaps.push({ el, t0: actor.time, right: dx > 0 })
  holdAt(actor, anchorOn(el, 0.5, 0.5), 'move', config.settle)
}

const ACTIONS = {
  frame: actFrame,
  typebox: actTypeBox,
  typeclick: actTypeClick,
  paint: actPaint,
  pen: actPen,
  nudge: actNudge,
}

function takeSnapshot(plan, cursor, track) {
  const { run } = plan
  return {
    track: { ...track },
    pos: cursor.pos,
    picked: cursor.picked,
    segs: cursor.segs.length,
    presses: cursor.presses.length,
    types: run.types.length,
    pens: run.pens.length,
    floods: run.floods.length,
    snaps: run.snaps.length,
  }
}

function restoreSnapshot(plan, cursor, track, snapshot) {
  const { run } = plan
  for (const key of Object.keys(track)) {
    if (!(key in snapshot.track)) delete track[key]
  }
  Object.assign(track, snapshot.track)
  cursor.pos = snapshot.pos
  cursor.picked = snapshot.picked
  cursor.segs.length = snapshot.segs
  cursor.presses.length = snapshot.presses
  run.types.length = snapshot.types
  run.pens.length = snapshot.pens
  run.floods.length = snapshot.floods
  run.snaps.length = snapshot.snaps
}

export function perform(plan, job, cursor, candidate, start) {
  const track = plan.byEl.get(candidate.el)
  const snapshot = takeSnapshot(plan, cursor, track)
  const actor = { plan, cursor, start, time: start }
  ACTIONS[candidate.kind](actor, candidate)
  const arrive = cursor.segs.length > snapshot.segs ? cursor.segs[snapshot.segs].t1 : start
  const rest = selfDrawLater(plan, job, candidate.el, arrive)
  if (Math.max(actor.time, rest) + renderLength(plan.config, job) <= plan.total) return { end: actor.time, arrive }
  restoreSnapshot(plan, cursor, track, snapshot)
  return null
}
