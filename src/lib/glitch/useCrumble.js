import { useCallback, useEffect, useRef } from 'react'
import { reducedMotion } from '../pixel/reducedMotion.js'
import { createCrumble, startCrumble, stopCrumble } from './crumble.js'

function runStop(stop) {
  if (stop.current) stop.current()
}

export function useCrumble() {
  const box = useRef(null)
  const overlay = useRef(null)
  const stop = useRef(null)

  const onPointerEnter = useCallback((event) => {
    if (event.pointerType === 'touch' || reducedMotion() || stop.current) return
    if (!box.current || !overlay.current) return
    const crumble = createCrumble(box.current, overlay.current)
    startCrumble(crumble)
    stop.current = () => {
      stopCrumble(crumble)
      stop.current = null
    }
  }, [])

  const onPointerLeave = useCallback(() => runStop(stop), [])

  useEffect(() => () => runStop(stop), [])

  return { box, overlay, onPointerEnter, onPointerLeave }
}
