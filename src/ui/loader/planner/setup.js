import { blockList } from '../../../lib/plan.js'
import { clamp } from '../../../lib/motion.js'
import { CREW, NEVER, PARTS } from '../constants.js'
import { byDocument, fixedPoint, isSized } from '../geometry.js'
import { collectCandidates, collectParts, trackName, trimCandidates } from './candidates.js'
import { renderLength } from './schedule.js'

export function createPlanState(stage, config, swatch) {
  const blocks = blockList()
  return {
    config,
    width: stage.width,
    height: stage.height,
    blocks,
    blockEls: new Set(blocks.map((block) => block.el)),
    pick: swatchPoint(swatch),
    tracks: [],
    byEl: new Map(),
    jobs: [],
    total: 0,
    heldFigures: new Set(),
    used: new Map(),
    scanned: 0,
    closed: false,
  }
}

function swatchPoint(swatch) {
  const rect = swatch ? swatch.getBoundingClientRect() : null
  if (!rect || rect.width <= 0) return null
  return fixedPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
}

function createTrack(plan, el, props) {
  const track = { id: `w${plan.tracks.length}`, el, name: trackName(el), start: NEVER, dur: plan.config.self, fillAt: NEVER, ...props }
  plan.tracks.push(track)
  plan.byEl.set(el, track)
  return track
}

function isOwnedBy(el, top, blockEls) {
  for (let up = el.parentElement; up && up !== top; up = up.parentElement) {
    if (blockEls.has(up)) return false
  }
  return true
}

export function addBlockJob(plan, block) {
  const { config } = plan
  if (!isSized(block.el)) return
  const elements = [...block.el.querySelectorAll(PARTS)].filter((el) => isOwnedBy(el, block.el, plan.blockEls) && isSized(el))
  const parts = collectParts(elements, config.parts)
  const candidates = collectCandidates(block, elements)
  const container = createTrack(plan, block.el, { name: block.name, start: 0.05 + plan.jobs.length * config.selfGap })
  const members = [...parts]
  trimCandidates(candidates, members, config.extra)
  members.sort(byDocument)
  for (const el of members) {
    if (!plan.byEl.has(el)) createTrack(plan, el, {})
  }
  plan.jobs.push({ block, container, members, cands: candidates, state: 'idle', index: plan.jobs.length, renderAt: NEVER })
}

function collectLoose(node, blockEls, loose) {
  for (const el of node.children) {
    if (blockEls.has(el)) continue
    if ([...blockEls].some((blockEl) => el.contains(blockEl))) {
      collectLoose(el, blockEls, loose)
      continue
    }
    if (isSized(el) && !el.matches('[aria-hidden="true"], .sr-only')) loose.push(el)
  }
}

export function attachLooseElements(plan) {
  const loose = []
  const content = document.getElementById('content')
  if (content) collectLoose(content, plan.blockEls, loose)
  for (const el of loose) {
    const job = plan.jobs.find((candidate) => byDocument(el, candidate.block.el) < 0) || plan.jobs[plan.jobs.length - 1]
    if (!job || plan.byEl.has(el)) continue
    createTrack(plan, el, {})
    job.members.push(el)
    job.members.sort(byDocument)
  }
}

export function scheduleTurns(plan) {
  const { config, jobs } = plan
  const count = jobs.length
  plan.total = clamp(1.6 + 0.6 * count, 3, config.total)
  for (const job of jobs) {
    const selfLength = Math.max(0, job.members.length - 1) * config.selfGap + config.self + renderLength(config, job)
    const evenTurn = 0.1 + (job.index / Math.max(1, count - 1)) * (plan.total - 2)
    job.turn = Math.max(0.1, Math.min(evenTurn, plan.total - selfLength))
  }
}

export function resetBuildMarks(tracks) {
  for (const el of document.querySelectorAll('[data-grid-wait]')) delete el.dataset.gridWait
  for (const track of tracks) track.el.dataset.build = 'wait'
}

export function createCrew(width, height) {
  const starts = [
    [width * 0.3, height * 0.86],
    [width * 0.6, height * 0.8],
    [width * 0.84, height * 0.62],
  ]
  return CREW.map((member, i) => {
    const [x, y] = starts[i]
    const home = fixedPoint(x, y)
    return { ...member, segs: [{ to: home.live, tool: 'select' }], pos: home.doc, free: 0.1 + i * 0.12, in: i * 0.12, out: NEVER, presses: [], picked: false, bow: i % 2 ? -1 : 1, away: false }
  })
}

export function createRun(plan) {
  const { config, tracks, crew } = plan
  return {
    tracks,
    fills: tracks,
    types: [],
    pens: [],
    floods: [],
    snaps: [],
    crew,
    ticks: [],
    enter: config.enter,
    exit: config.exit,
    fade: config.fade,
    renderStart: NEVER,
    layersOff: NEVER,
    end: NEVER,
  }
}
