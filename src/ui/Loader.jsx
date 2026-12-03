import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { reducedMotion } from '../lib/pixel.js'
import { outsideBuild } from '../lib/plan.js'
import { FirstRun } from './loader/FirstRun.jsx'
import { RouteRuns } from './loader/RouteRuns.jsx'

function firstPath(pathname) {
  if (reducedMotion() || outsideBuild(pathname)) return null
  return pathname
}

export function Loader() {
  const { pathname } = useLocation()
  const [first, setFirst] = useState(() => firstPath(pathname))
  if (reducedMotion()) return null
  return (
    <>
      {first && <FirstRun path={first} onDone={() => setFirst(null)} />}
      <RouteRuns />
    </>
  )
}
