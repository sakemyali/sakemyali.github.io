import { useMemo, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { morphKey, morphName, ownKey, subscribeMorph } from '../lib/morph.js'
import { reducedMotion } from '../lib/pixel.js'

const OFF = { active: false, box: {}, figure: {}, title: {} }

export function useMorph(key) {
  const current = useSyncExternalStore(subscribeMorph, morphKey)
  const { pathname } = useLocation()
  const active = !reducedMotion() && (key === current || key === ownKey(pathname))
  return useMemo(() => {
    if (!active) return OFF
    const name = morphName(key)
    const part = (p) => ({ viewTransitionName: `${name}-${p}`, viewTransitionClass: `morph-${p}` })
    return { active, box: part('box'), figure: part('figure'), title: part('title') }
  }, [active, key])
}
