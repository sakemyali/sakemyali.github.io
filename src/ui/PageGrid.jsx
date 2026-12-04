import { useEffect, useRef } from 'react'
import { createEngine } from '../lab/engine.js'
import { reducedMotion } from '../lib/pixel.js'

export function PageGrid({ engineRef }) {
  const ref = useRef(null)

  useEffect(() => {
    const engine = createEngine(ref.current, { reduced: reducedMotion() })
    if (engineRef) engineRef.current = engine
    return () => {
      engine.destroy()
      if (engineRef && engineRef.current === engine) engineRef.current = null
    }
  }, [engineRef])

  return <canvas ref={ref} aria-hidden="true" className="page-grid" />
}
