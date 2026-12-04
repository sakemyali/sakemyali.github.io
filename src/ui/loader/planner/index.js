import { isVisible } from '../geometry.js'
import { claimJob, leaveStage } from './crew.js'
import { holdFigures } from './figures.js'
import { scheduleRender, selfDraw } from './schedule.js'
import { addBlockJob, attachLooseElements, createCrew, createPlanState, createRun, resetBuildMarks, scheduleTurns } from './setup.js'

export function createPlan(stage, config, swatch) {
  const plan = createPlanState(stage, config, swatch)
  for (const block of plan.blocks) addBlockJob(plan, block)
  attachLooseElements(plan)
  scheduleTurns(plan)
  resetBuildMarks(plan.tracks)
  plan.crew = createCrew(plan.width, plan.height)
  plan.run = createRun(plan)
  holdFigures(plan, 0)
  return plan
}

function stepCrew(plan, t) {
  for (const cursor of plan.crew) {
    if (t < cursor.free) continue
    if (claimJob(plan, cursor, t)) continue
    if (cursor.idle == null) cursor.idle = t
    if (!cursor.away && t - cursor.idle >= 0.35) leaveStage(plan, cursor, t)
  }
}

function startDueJobs(plan, t) {
  for (const job of plan.jobs) {
    if (job.state !== 'idle' || t < job.turn) continue
    job.state = 'self'
    scheduleRender(plan, job, selfDraw(plan, job, t) + 0.05)
  }
}

function isSettled(plan, t) {
  if (plan.jobs.some((job) => job.state === 'idle')) return false
  if (plan.crew.some((cursor) => t < cursor.free)) return false
  return !plan.jobs.some((job) => job.state === 'self' && t <= job.renderAt - 0.2 && isVisible(job.block.el, 40, plan.width, plan.height))
}

function closePlan(plan, t) {
  const { config, run } = plan
  plan.closed = true
  for (const cursor of plan.crew) {
    if (!cursor.away) leaveStage(plan, cursor, t)
    cursor.out = t
  }
  const last = Math.max(...run.ticks.map((tick) => tick.at))
  run.layersOff = last + 0.3
  run.end = Math.max(last + config.fill + 0.1, t + config.exit)
}

export function stepPlan(plan, t) {
  if (plan.closed) return
  if (t - plan.scanned > 0.2) {
    plan.scanned = t
    holdFigures(plan, t)
  }
  stepCrew(plan, t)
  startDueJobs(plan, t)
  if (!isSettled(plan, t)) return
  closePlan(plan, t)
}
