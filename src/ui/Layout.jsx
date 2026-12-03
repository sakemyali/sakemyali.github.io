import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { outsideBuild, ready } from '../lib/plan.js'
import { commitRoute, reloadOnce, waitForPage } from './layout/routeChange.js'
import { seekHash, skipToContent } from './layout/scroll.js'
import { Loader } from './Loader.jsx'
import { PageGrid } from './PageGrid.jsx'
import { PlanFrames, PlanLayers } from './Plan.jsx'
import { TopBar } from './TopBar.jsx'

function useManualScrollRestoration() {
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  }, [])
}

function useRouteChange(location, navType, shown, scrolls, setView) {
  useEffect(() => {
    const previous = shown.current
    const navigation = { live: true, location, navType, previous, shown, scrolls: scrolls.current, setView }
    waitForPage(location, previous).then(
      (target) => commitRoute(navigation, target),
      () => reloadOnce(location.pathname),
    )
    return () => {
      navigation.live = false
    }
  }, [location, navType, shown, scrolls, setView])
}

function useGridMeasure(view, grid, loader) {
  useEffect(() => {
    if (view) grid.current?.measure()
  }, [view, grid])

  useEffect(() => {
    const box = loader.current
    if (!box) return
    const watch = new MutationObserver(() => grid.current?.measure())
    watch.observe(box, { childList: true })
    return () => watch.disconnect()
  }, [grid, loader])
}

export default function Layout() {
  const location = useLocation()
  const navType = useNavigationType()
  const [view, setView] = useState(null)
  const shown = useRef(null)
  const scrolls = useRef({ byKey: new Map(), byPath: new Map() })
  const grid = useRef(null)
  const loader = useRef(null)

  useManualScrollRestoration()
  useRouteChange(location, navType, shown, scrolls, setView)

  useLayoutEffect(() => {
    if (view) ready(view.location.pathname)
  }, [view])

  useEffect(() => {
    if (view && view.location.hash && !view.restored) return seekHash(view.location.hash, view.settled)
  }, [view])

  useGridMeasure(view, grid, loader)

  const Page = view ? view.Page : null
  const path = view ? view.location.pathname : location.pathname

  return (
    <>
      {!outsideBuild(path) && <PageGrid engineRef={grid} />}
      <div className="page-body relative z-[1] flex min-h-screen flex-col">
        <a href="#content" className="skip-link label" onClick={skipToContent}>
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
