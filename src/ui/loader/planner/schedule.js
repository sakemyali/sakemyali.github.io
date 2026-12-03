import { NEVER } from '../constants.js'

export function renderLength(config, job) {
  return 0.05 + Math.max(0, job.members.length - 1) * config.fillGap + config.fill
}

function selfDrawEnd(config, from, count) {
  return from + Math.max(0, count - 1) * config.selfGap + config.self
}

export function selfDraw(plan, job, from) {
  const { config } = plan
  let count = 0
  for (const el of job.members) {
    const track = plan.byEl.get(el)
    if (track.start !== NEVER) continue
    track.start = from + count * config.selfGap
    track.dur = config.self
    count++
  }
  return selfDrawEnd(config, from, count)
}

export function selfDrawLater(plan, job, skip, from) {
  const count = job.members.filter((el) => el !== skip && plan.byEl.get(el).start === NEVER).length
  return selfDrawEnd(plan.config, from, count)
}

export function scheduleRender(plan, job, from) {
  const { config, run } = plan
  const own = job.members.map((el) => plan.byEl.get(el))
  let next = from
  for (const track of own) {
    track.fillAt = Math.max(next, track.start + track.dur + 0.05)
    next = track.fillAt + config.fillGap
    if (track.typed) track.typed.until = track.fillAt + config.fill
  }
  const fillTimes = own.map((track) => track.fillAt)
  job.container.fillAt = own.length ? Math.min(...fillTimes) : from
  job.renderAt = job.container.fillAt
  const done = own.length ? Math.max(...fillTimes) : from
  endJobMarks(plan, job)
  setJobTick(run, job, done)
  run.renderStart = Math.min(...plan.jobs.map((other) => other.renderAt))
}

function endJobMarks(plan, job) {
  const { run, byEl } = plan
  for (const flood of run.floods) {
    if (job.members.includes(flood.el)) flood.out = byEl.get(flood.el).fillAt + 0.15
  }
  for (const pen of run.pens) {
    if (job.members.includes(pen.el)) pen.out = byEl.get(pen.el).fillAt
  }
}

function setJobTick(run, job, at) {
  if (job.tick) {
    job.tick.at = at
    return
  }
  job.tick = { id: job.block.id, at }
  run.ticks.push(job.tick)
}
