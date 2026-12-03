import { emit, planState } from './store.js'

const GRID = '[data-grid-figure]'
const ARM_TIMEOUT = 2600

function holdsGridFigure(element) {
  return element.matches(GRID) || element.querySelector(GRID)
}

export function markWaiting(element) {
  if (planState.armed) element.dataset.build = 'wait'
  if ((planState.armed || planState.busy) && holdsGridFigure(element)) element.dataset.gridWait = ''
}

export function outsideBuild(pathname) {
  return pathname === '/lab' || pathname.startsWith('/lab/')
}

export function setBusy(on) {
  planState.busy = on
}

export function unwait(element) {
  if (!element) return
  if (element.dataset.build === 'wait') delete element.dataset.build
  delete element.dataset.gridWait
}

function disarm() {
  planState.armed = false
  document.querySelectorAll('[data-build="wait"]').forEach(unwait)
}

export function armRoute(after = null) {
  if (planState.busy) return
  planState.armed = true
  planState.hold = after
  clearTimeout(planState.armTimer)
  planState.armTimer = setTimeout(disarm, ARM_TIMEOUT)
}

export function getRoute() {
  return planState.route
}

function isWaiting(block) {
  return block.el && block.el.dataset.build === 'wait'
}

function startRoute() {
  planState.armed = false
  const ids = [...planState.blocks.values()].filter(isWaiting).map((block) => block.id)
  planState.route = { id: planState.route.id + 1, ids, after: planState.hold }
  planState.hold = null
}

export function ready(path) {
  planState.readyPath = path
  if (planState.armed) startRoute()
  emit()
}

export function isReady(path) {
  return planState.readyPath === path
}
