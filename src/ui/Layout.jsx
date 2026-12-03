import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { armRoute, outsideBuild, ready } from '../lib/plan.js'
import { dedupeNames, morphKey, namedElements, ownKey, setMorphKey } from '../lib/morph.js'
import { loaded, loadPage, preload } from '../lib/pages.js'
import { reducedMotion } from '../lib/pixel.js'
import { Loader } from './Loader.jsx'
import { PageGrid } from './PageGrid.jsx'
import { PlanFrames, PlanLayers } from './Plan.jsx'
import { TopBar } from './TopBar.jsx'

function seek(hash) {
  let tries = 0
  let raf = 0
  const id = hash.slice(1)
  const step = () => {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
    else if (tries++ < 120) raf = requestAnimationFrame(step)
  }
  step()
  return () => cancelAnimationFrame(raf)
}

function skip(e) {
  const main = document.getElementById('content')
  if (!main) return
  e.preventDefault()
  main.focus({ preventScroll: true })
  main.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
}

function within(ms, promise) {
  return Promise.race([promise, new Promise((r) => setTimeout(r, ms))])
}

function focusHeading() {
  const h1 = document.querySelector('#content h1')
  if (!h1) return
  if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1')
  h1.focus({ preventScroll: true })
}

function rowLink(box) {
  if (!box) return null
  return box.matches('a[href]') ? box : box.querySelector('a[href]')
}

function onScreen(el) {
  const r = el.getBoundingClientRect()
  return r.bottom > 0 && r.top < window.innerHeight && r.height > 0
}

export default function Layout() {
  const location = useLocation()
  const navType = useNavigationType()
  const [view, setView] = useState(null)
  const shown = useRef(null)
  const scrolls = useRef({ byKey: new Map(), byPath: new Map() })
  const grid = useRef(null)
  const loader = useRef(null)

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  }, [])

  useEffect(() => {
    let live = true
    const prev = shown.current
    const toKey = ownKey(location.pathname)
    const moving = prev && prev.pathname !== location.pathname
    const wait = (moving ? within(400, preload(location.pathname).catch(() => {})) : Promise.resolve()).then(() => loadPage(location.pathname))

    const commit = (target) => {
      if (!live) return
      const first = prev === null
      const same = !first && prev.pathname === location.pathname
      shown.current = location
      const next = { location, path: target.path, Page: loaded.get(target.path) }
      if (first || same) {
        setView(next)
        return
      }
      scrolls.current.byKey.set(prev.key, window.scrollY)
      scrolls.current.byPath.set(prev.pathname, window.scrollY)
      const reduced = reducedMotion()
      const fromKey = ownKey(prev.pathname)
      const mode = toKey ? 'open' : fromKey ? 'back' : 'plain'
      const key = toKey || fromKey || morphKey()
      const build = !reduced && mode !== 'back' && !outsideBuild(location.pathname)
      const saved = navType === 'POP' ? scrolls.current.byKey.get(location.key) : mode === 'back' ? scrolls.current.byPath.get(location.pathname) : undefined
      const root = document.documentElement
      let vt = null
      let restore = []

      const update = () => {
        if (build) armRoute(mode === 'open' && vt ? vt.finished : null)
        flushSync(() => {
          if (key) setMorphKey(key)
          setView(next)
        })
        const box = mode === 'back' && fromKey ? namedElements(fromKey, 'box')[0] : null
        if (location.hash) window.scrollTo(0, window.scrollY)
        else if (saved != null) window.scrollTo(0, saved)
        else if (box) {
          const r = box.getBoundingClientRect()
          window.scrollTo(0, Math.max(0, window.scrollY + r.top - (window.innerHeight - r.height) / 2))
        } else window.scrollTo(0, 0)
        if (vt) {
          if (box && !onScreen(box)) {
            root.dataset.morph = 'fade'
            for (const part of ['box', 'figure', 'title']) {
              for (const el of namedElements(fromKey, part)) {
                restore.push([el, el.style.viewTransitionName])
                el.style.viewTransitionName = 'none'
              }
            }
          }
          restore = restore.concat(dedupeNames())
        }
        if (mode === 'back') {
          const link = rowLink(box)
          if (link) link.focus({ preventScroll: true })
        } else focusHeading()
      }

      if (reduced || !document.startViewTransition) {
        update()
        return
      }
      const before = dedupeNames()
      root.dataset.morph = mode
      vt = document.startViewTransition(update)
      vt.ready.catch(() => {})
      vt.finished
        .finally(() => {
          delete root.dataset.morph
          before.concat(restore).forEach(([el, name]) => {
            el.style.viewTransitionName = name
          })
        })
        .catch(() => {})
    }

    wait.then(commit, () => {
      if (sessionStorage.getItem('reload') === location.pathname) return
      sessionStorage.setItem('reload', location.pathname)
      window.location.reload()
    })
    return () => {
      live = false
    }
  }, [location, navType])

  useLayoutEffect(() => {
    if (view) ready(view.location.pathname)
  }, [view])

  useEffect(() => {
    if (view && view.location.hash) return seek(view.location.hash)
  }, [view])

  useEffect(() => {
    if (view) grid.current?.measure()
  }, [view])

  useEffect(() => {
    const box = loader.current
    if (!box) return
    const watch = new MutationObserver(() => grid.current?.measure())
    watch.observe(box, { childList: true })
    return () => watch.disconnect()
  }, [])

  const Page = view ? view.Page : null
  const path = view ? view.location.pathname : location.pathname

  return (
    <>
      {!outsideBuild(path) && <PageGrid engineRef={grid} />}
      <div className="page-body relative z-[1] flex min-h-screen flex-col">
        <a href="#content" className="skip-link label" onClick={skip}>
          Skip to content
        </a>
        <TopBar />
        <main id="content" tabIndex={-1} key={view ? view.location.pathname : 'empty'} className="flex-1 outline-none">
          {view && (
            <Routes location={view.location}>
              <Route path={view.path} element={<Page />} />
            </Routes>
          )}
        </main>
      </div>
      <PlanFrames />
      <div ref={loader} className="contents">
        <Loader />
      </div>
      <PlanLayers />
    </>
  )
}
