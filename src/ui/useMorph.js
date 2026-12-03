import { useMemo, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { morphKey, morphName, ownKey, subscribeMorph } from '../lib/morph.js'
import { reducedMotion } from '../lib/pixel.js'

const OFF = { active: false, box: {}, figure: {}, title: {} }

function partStyle(name, part) {
  return { viewTransitionName: `${name}-${part}`, viewTransitionClass: `morph-${part}` }
}

function morphStyles(key) {
  const name = morphName(key)
  return { active: true, box: partStyle(name, 'box'), figure: partStyle(name, 'figure'), title: partStyle(name, 'title') }
}

export function useMorph(key) {
  const current = useSyncExternalStore(subscribeMorph, morphKey)
  const { pathname } = useLocation()
  const active = !reducedMotion() && (key === current || key === ownKey(pathname))
  return useMemo(() => (active ? morphStyles(key) : OFF), [active, key])
}
