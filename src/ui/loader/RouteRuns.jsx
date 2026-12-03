import { useState, useSyncExternalStore } from 'react'
import { getRoute, subscribe } from '../../lib/plan.js'
import { RouteRun } from './RouteRun.jsx'

export function RouteRuns() {
  const route = useSyncExternalStore(subscribe, getRoute)
  const [done, setDone] = useState(0)
  if (route.id <= done || !route.ids.length) return null
  return <RouteRun key={route.id} ids={route.ids} after={route.after} onDone={() => setDone(route.id)} />
}
