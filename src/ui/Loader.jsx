import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { reducedMotion } from '../lib/pixel.js'
import { FirstRun } from './loader/FirstRun.jsx'
import { RouteRuns } from './loader/RouteRuns.jsx'

function firstPath(pathname) {
  return reducedMotion() ? null : pathname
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
