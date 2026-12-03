import { beginRun, blockList, fontsReady, isReady, markBuilt, setBusy, showLayers, startIntro, unwait } from '../../lib/plan.js'
import { releaseGridWaits, settle } from './build.js'
import { FIRST, GRID } from './constants.js'
import { paint } from './draw/paint.js'
import { createPlan, stepPlan } from './planner/index.js'
import { createStage, disposeStage } from './stage.js'

const SKIP_EVENTS = ['pointerdown', 'keydown']
const SKIP_OPTIONS = { capture: true, passive: true }

export function startFirstRun({ canvas, cover, strip, swatch, path, done }) {
  const session = {
    canvas,
    cover,
    strip,
    swatch,
    path,
    done,
    stage: createStage(canvas),
    items: [...strip.querySelectorAll('[data-tool]')],
    plan: null,
    origin: 0,
    raf: 0,
    introDone: false,
    layersOff: false,
    skipped: false,
    skipTimer: 0,
    lit: '',
    filled: new Set(),
    ticked: new Set(),
  }
  setBusy(true)
  beginRun()
  holdGridBlocks()
  session.layersIn = setTimeout(() => openTools(session), 100)
  session.born = performance.now()
  session.raf = requestAnimationFrame((now) => onFrame(session, now))
  session.onSkip = () => skipRun(session)
  SKIP_EVENTS.forEach((event) => window.addEventListener(event, session.onSkip, SKIP_OPTIONS))
  return () => stopFirstRun(session)
}

function stopFirstRun(session) {
  cancelAnimationFrame(session.raf)
  clearTimeout(session.skipTimer)
  clearTimeout(session.layersIn)
  SKIP_EVENTS.forEach((event) => window.removeEventListener(event, session.onSkip, SKIP_OPTIONS))
  showLayers(false)
  setBusy(false)
  disposeStage(session.stage)
  if (session.plan) session.plan.run.fills.forEach((track) => unwait(track.el))
  releaseGridWaits()
}

function holdGridBlocks() {
  for (const block of blockList()) {
    if (block.el.querySelector(GRID)) block.el.dataset.gridWait = ''
  }
}

function openTools(session) {
  showLayers(true)
  session.strip.dataset.open = ''
}

function closeTools(session) {
  showLayers(false)
  delete session.strip.dataset.open
}

function lightTools(session, tools) {
  const key = [...tools].sort().join()
  if (key === session.lit) return
  session.lit = key
  for (const el of session.items) {
    if (tools.has(el.dataset.tool)) el.dataset.on = ''
    else delete el.dataset.on
  }
}

function finish(session) {
  cancelAnimationFrame(session.raf)
  session.done()
}

function startIntroOnce(session, now) {
  if (session.introDone) return
  session.introDone = true
  session.cover.style.pointerEvents = 'none'
  startIntro(now, 'first')
}

function settleRemaining(session, after) {
  for (const track of session.plan.run.fills) {
    if (session.filled.has(track.id) || !track.el.isConnected) continue
    session.filled.add(track.id)
    settle(track.el, 'fill-skip', after)
  }
}

function skipRun(session) {
  if (session.skipped) return
  session.skipped = true
  cancelAnimationFrame(session.raf)
  const fadeTime = FIRST.skip * 1000
  session.canvas.style.transition = `opacity ${fadeTime}ms ease-out`
  session.canvas.style.opacity = '0'
  session.cover.style.pointerEvents = 'none'
  if (!session.plan) document.querySelectorAll('[data-build="wait"]').forEach((el) => settle(el, 'fill-skip', fadeTime + 600))
  startIntroOnce(session, performance.now())
  if (session.plan) settleRemaining(session, fadeTime + 600)
  markBuilt(blockList().map((block) => block.id))
  releaseGridWaits()
  lightTools(session, new Set())
  closeTools(session)
  session.skipTimer = setTimeout(() => session.done(), fadeTime + 40)
}

function onFrame(session, now) {
  session.raf = requestAnimationFrame((next) => onFrame(session, next))
  try {
    advance(session, now)
  } catch {
    skipRun(session)
  }
}

function isPageReady(session, elapsed) {
  if (!isReady(session.path)) return false
  return fontsReady() || elapsed >= FIRST.fontWait
}

function beginPlan(session, now) {
  const elapsed = (now - session.born) / 1000
  if (!isPageReady(session, elapsed)) {
    if (elapsed >= FIRST.giveUp) finish(session)
    return false
  }
  session.plan = createPlan(session.stage, FIRST, session.swatch)
  session.origin = now
  return true
}

function freeFloods(run, t) {
  for (const flood of run.floods) {
    if (flood.freed || t < flood.t0) continue
    flood.freed = true
    delete flood.el.dataset.gridWait
  }
}

function fillDueTracks(session, t) {
  for (const track of session.plan.run.fills) {
    if (session.filled.has(track.id) || t < track.fillAt) continue
    session.filled.add(track.id)
    if (track.el.isConnected) settle(track.el, 'fill', FIRST.fill * 1000 + 1300)
  }
}

function markDueTicks(session, t) {
  const due = session.plan.run.ticks.filter((tick) => !session.ticked.has(tick.id) && t >= tick.at).map((tick) => tick.id)
  if (!due.length) return
  due.forEach((id) => session.ticked.add(id))
  markBuilt(due)
}

function advance(session, now) {
  if (!session.plan && !beginPlan(session, now)) return
  const t = (now - session.origin) / 1000
  const { run } = session.plan
  stepPlan(session.plan, t)
  freeFloods(run, t)
  paint(session.stage, run, t)
  if (!session.layersOff) lightTools(session, run.inUse)
  if (t >= run.renderStart) startIntroOnce(session, now)
  fillDueTracks(session, t)
  markDueTicks(session, t)
  if (!session.layersOff && t >= run.layersOff) {
    session.layersOff = true
    lightTools(session, new Set())
    closeTools(session)
  }
  if (t >= run.end) finish(session)
}
