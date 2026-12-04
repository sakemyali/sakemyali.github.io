import { clamp } from '../../../lib/motion.js'
import { FRESH_ONLY, PREFER } from '../constants.js'
import { cursorAt } from '../cursorPath.js'
import { areaOf, fixedPoint, isVisible } from '../geometry.js'
import { perform } from './actions.js'
import { scheduleRender, selfDraw } from './schedule.js'

const OFFSTAGE = 28

function isOnStage(point, width, height) {
  return point.x > -8 && point.x < width + 8 && point.y > -8 && point.y < height + 8
}

function edgePoint(point, inside, width, height) {
  if (!inside) return { x: clamp(point.x, -OFFSTAGE, width + OFFSTAGE), y: clamp(point.y, -OFFSTAGE, height + OFFSTAGE) }
  const distances = [point.x, width - point.x, point.y, height - point.y]
  const nearest = distances.indexOf(Math.min(...distances))
  const exits = [
    { x: -OFFSTAGE, y: point.y },
    { x: width + OFFSTAGE, y: point.y },
    { x: point.x, y: -OFFSTAGE },
    { x: point.x, y: height + OFFSTAGE },
  ]
  return exits[nearest]
}

function enterStage(plan, cursor, t) {
  const point = cursorAt(cursor, t)
  if (isOnStage(point, plan.width, plan.height) && !cursor.away) return
  const edge = edgePoint(point, false, plan.width, plan.height)
  const entry = fixedPoint(edge.x, edge.y)
  cursor.segs.push({ kind: 'hold', t0: t, t1: t, tool: point.tool, to: entry.live })
  cursor.pos = entry.doc
  cursor.away = false
}

export function leaveStage(plan, cursor, t) {
  const exitTime = plan.config.exit
  const point = cursorAt(cursor, t)
  const edge = edgePoint(point, isOnStage(point, plan.width, plan.height), plan.width, plan.height)
  const exit = fixedPoint(edge.x, edge.y)
  cursor.segs.push({ kind: 'move', t0: t, t1: t + exitTime, tool: point.tool, to: exit.live })
  cursor.pos = exit.doc
  cursor.free = t + exitTime
  cursor.away = true
}

function rankOf(used, candidate) {
  return (used.get(candidate.kind) || 0) * 10 + PREFER.indexOf(candidate.kind)
}

function isCandidateOpen(plan, candidate, fresh, t) {
  if (!isVisible(candidate.el, 1, plan.width, plan.height)) return false
  if (!fresh && FRESH_ONLY.includes(candidate.kind)) return false
  return plan.byEl.get(candidate.el).fillAt > t + 0.3
}

function spareMember(plan, job, options) {
  return job.members.find((el) => isVisible(el, 12, plan.width, plan.height) && !options.some((option) => option.el === el) && areaOf(el) >= 600)
}

function jobOptions(plan, job, t) {
  const fresh = job.state === 'idle'
  const options = job.cands.filter((candidate) => isCandidateOpen(plan, candidate, fresh, t))
  if (fresh) {
    const spare = spareMember(plan, job, options)
    if (spare) options.push({ kind: 'frame', el: spare })
  }
  return options.sort((first, second) => rankOf(plan.used, first) - rankOf(plan.used, second))
}

function isClaimable(plan, job, t) {
  if (job.state === 'claimed') return false
  if (job.state === 'self' && t > job.renderAt - 0.2) return false
  return isVisible(job.block.el, 40, plan.width, plan.height)
}

function tryCandidate(plan, job, cursor, candidate, t) {
  const before = { pos: cursor.pos, away: cursor.away, segs: cursor.segs.length }
  enterStage(plan, cursor, t)
  const done = perform(plan, job, cursor, candidate, t)
  if (!done) {
    cursor.pos = before.pos
    cursor.away = before.away
    cursor.segs.length = before.segs
    return false
  }
  plan.used.set(candidate.kind, (plan.used.get(candidate.kind) || 0) + 1)
  job.state = 'claimed'
  const selfEnd = selfDraw(plan, job, done.arrive)
  scheduleRender(plan, job, Math.max(done.end, selfEnd) + 0.05)
  cursor.free = done.end
  cursor.idle = null
  return true
}

export function claimJob(plan, cursor, t) {
  for (const job of plan.jobs) {
    if (!isClaimable(plan, job, t)) continue
    for (const candidate of jobOptions(plan, job, t)) {
      if (tryCandidate(plan, job, cursor, candidate, t)) return true
    }
  }
  return false
}
