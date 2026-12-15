import { useEffect, useState } from 'react'
import { TRAIL_ATTRIBUTE } from '../lab/engine/trail.js'

export const TRAIL_KEY = 'trail'

export function readTrail(storage) {
  try {
    return storage.getItem(TRAIL_KEY) !== 'off'
  } catch {
    return true
  }
}

export function storeTrail(storage, on) {
  try {
    storage.setItem(TRAIL_KEY, on ? 'on' : 'off')
    return true
  } catch {
    return false
  }
}

function browserStorage() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function useTrail() {
  const [on, setOn] = useState(() => readTrail(browserStorage()))

  useEffect(() => {
    document.documentElement.setAttribute(TRAIL_ATTRIBUTE, on ? 'on' : 'off')
  }, [on])

  function toggle() {
    const next = !on
    storeTrail(browserStorage(), next)
    setOn(next)
  }

  return [on, toggle]
}
