const listeners = new Set()
const blocks = new Map()
let hovered = []
let leaving = new Map()
let readyPath = null
let fonts = false
let intro = { at: null, kind: null, id: 0 }
let built = new Set()
let layers = false
let layersTimer = 0
let version = 0
let armed = false
let armTimer = 0
let busy = false
let route = { id: 0, ids: [], after: null }
let hold = null

const LEAVE = 160
const GRID = '[data-grid-figure]'

function emit() {
  version++
  listeners.forEach((fn) => fn())
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getVersion() {
  return version
}

export function register(id, el, name, carry = false) {
  blocks.set(id, { id, el, name, carry })
  if (armed && !carry && el) el.dataset.build = 'wait'
  if ((armed || busy) && !carry && el && (el.matches(GRID) || el.querySelector(GRID))) el.dataset.gridWait = ''
  emit()
}

export function outsideBuild(pathname) {
  return pathname === '/lab' || pathname.startsWith('/lab/')
}

export function setBusy(on) {
  busy = on
}

export function unwait(el) {
  if (!el) return
  if (el.dataset.build === 'wait') delete el.dataset.build
  delete el.dataset.gridWait
}

export function armRoute(after = null) {
  if (busy) return
  armed = true
  hold = after
  clearTimeout(armTimer)
  armTimer = setTimeout(() => {
    armed = false
    document.querySelectorAll('[data-build="wait"]').forEach(unwait)
  }, 2600)
}

export function getRoute() {
  return route
}

export function unregister(id) {
  if (!blocks.delete(id)) return
  hovered = hovered.filter((h) => h !== id)
  leaving.delete(id)
  built.delete(id)
  emit()
}

function byDocument(a, b) {
  return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
}

export function blockById(id) {
  const b = blocks.get(id)
  return b && b.el && b.el.isConnected ? b : null
}

export function blockList() {
  return [...blocks.values()].filter((b) => b.el && b.el.isConnected).sort(byDocument)
}

export function ready(path) {
  readyPath = path
  if (armed) {
    armed = false
    const ids = [...blocks.values()].filter((b) => b.el && b.el.dataset.build === 'wait').map((b) => b.id)
    route = { id: route.id + 1, ids, after: hold }
    hold = null
  }
  emit()
}

export function isReady(path) {
  return readyPath === path
}

if (typeof document !== 'undefined' && document.fonts) {
  document.fonts.ready.then(() => {
    fonts = true
    emit()
  })
} else {
  fonts = true
}

export function fontsReady() {
  return fonts
}

export function beginRun() {
  built = new Set()
  clearTimeout(layersTimer)
  emit()
}

export function startIntro(at, kind) {
  intro = { at, kind, id: intro.id + 1 }
  emit()
}

export function getIntro() {
  return intro
}

export function markBuilt(ids) {
  let changed = false
  ids.forEach((id) => {
    if (!built.has(id)) {
      built.add(id)
      changed = true
    }
  })
  if (changed) emit()
}

export function isBuilt(id) {
  return built.has(id)
}

export function showLayers(on, after = 0) {
  clearTimeout(layersTimer)
  const apply = () => {
    if (layers === on) return
    layers = on
    emit()
  }
  if (after) layersTimer = setTimeout(apply, after)
  else apply()
}

export function layersShown() {
  return layers
}

export function layerList() {
  const seen = new Set()
  const out = []
  for (const b of blockList()) {
    if (seen.has(b.name)) continue
    seen.add(b.name)
    out.push({ id: b.id, name: b.name, built: built.has(b.id) })
  }
  return out
}

function top() {
  return hovered[hovered.length - 1]
}

function release(id) {
  const at = performance.now()
  leaving.set(id, at)
  setTimeout(() => {
    if (leaving.get(id) !== at) return
    leaving.delete(id)
    emit()
  }, LEAVE)
}

export function hoverIn(id) {
  const before = top()
  hovered = [...hovered.filter((h) => h !== id), id]
  leaving.delete(id)
  if (before && before !== id) release(before)
  emit()
}

export function hoverOut(id) {
  if (!hovered.includes(id)) return
  const before = top()
  hovered = hovered.filter((h) => h !== id)
  if (before === id) release(id)
  const after = top()
  if (after) leaving.delete(after)
  emit()
}

export function frameList() {
  const out = []
  leaving.forEach((_, id) => {
    const b = blocks.get(id)
    if (b && b.el && id !== top()) out.push({ id, el: b.el, name: b.name, state: 'leave' })
  })
  const b = blocks.get(top())
  if (b && b.el) out.push({ id: b.id, el: b.el, name: b.name, state: 'hover' })
  return out
}
