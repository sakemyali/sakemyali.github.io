import { outsideBuild } from '../../lib/plan.js'
import { morphKey, ownKey } from '../../lib/morph.js'
import { loaded, loadPage, preload } from '../../lib/pages.js'
import { reducedMotion } from '../../lib/pixel.js'
import { runViewTransition, swapView } from './viewTransition.js'

const PRELOAD_WAIT = 400

function within(ms, promise) {
  return Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms))])
}

export function waitForPage(location, previous) {
  const moving = previous && previous.pathname !== location.pathname
  const warm = moving ? within(PRELOAD_WAIT, preload(location.pathname).catch(() => {})) : Promise.resolve()
  return warm.then(() => loadPage(location.pathname))
}

export function reloadOnce(pathname) {
  if (sessionStorage.getItem('reload') === pathname) return
  sessionStorage.setItem('reload', pathname)
  window.location.reload()
}

function transitionMode(toKey, fromKey, returning) {
  if (toKey) return 'open'
  if (fromKey && returning) return 'back'
  return 'plain'
}

function transitionKey(mode, toKey, fromKey) {
  if (toKey) return toKey
  if (mode === 'back') return fromKey
  if (fromKey) return null
  return morphKey()
}

function savedScroll(scrolls, location, navType) {
  if (navType === 'POP') return scrolls.byKey.get(location.key)
  if (location.state?.returning) return scrolls.byPath.get(location.pathname)
  return undefined
}

function rememberScroll(scrolls, previous) {
  scrolls.byKey.set(previous.key, window.scrollY)
  scrolls.byPath.set(previous.pathname, window.scrollY)
}

function createTransition(navigation, next, reduced) {
  const { location, previous, navType, scrolls, setView } = navigation
  const returning = navType === 'POP' || Boolean(location.state?.returning)
  const toKey = ownKey(location.pathname)
  const fromKey = ownKey(previous.pathname)
  const mode = transitionMode(toKey, fromKey, returning)
  return {
    location,
    next,
    setView,
    mode,
    fromKey,
    fromPath: previous.pathname,
    key: transitionKey(mode, toKey, fromKey),
    build: !reduced && mode !== 'back' && !outsideBuild(location.pathname),
    saved: savedScroll(scrolls, location, navType),
    root: document.documentElement,
    viewTransition: null,
    restore: [],
  }
}

export function commitRoute(navigation, target) {
  if (!navigation.live) return
  const { location, previous } = navigation
  navigation.shown.current = location
  const next = { location, path: target.path, Page: loaded.get(target.path), settled: null, restored: false }
  if (previous === null || previous.pathname === location.pathname) {
    navigation.setView(next)
    return
  }
  rememberScroll(navigation.scrolls, previous)
  const reduced = reducedMotion()
  const transition = createTransition(navigation, next, reduced)
  next.restored = transition.saved != null
  if (reduced || !document.startViewTransition) {
    swapView(transition)
    return
  }
  runViewTransition(transition)
}
