import { useSyncExternalStore } from 'react'
import { getVersion, subscribe } from '../../lib/plan.js'

export function usePlanVersion() {
  useSyncExternalStore(subscribe, getVersion)
}
