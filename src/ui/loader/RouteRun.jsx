import { useEffect, useRef } from 'react'
import { startRouteRun } from './routeRunSession.js'

export function RouteRun({ ids, after, onDone }) {
  const canvasRef = useRef(null)
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(() => startRouteRun({ canvas: canvasRef.current, ids, after, done: () => doneRef.current() }), [ids, after])

  return <canvas ref={canvasRef} aria-hidden="true" className="loader-marks" />
}
