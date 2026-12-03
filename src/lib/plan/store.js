const listeners = new Set()

export const planState = {
  version: 0,
  blocks: new Map(),
  hovered: [],
  leaving: new Map(),
  readyPath: null,
  fonts: false,
  intro: { at: null, kind: null, id: 0 },
  built: new Set(),
  layers: false,
  layersTimer: 0,
  armed: false,
  armTimer: 0,
  busy: false,
  route: { id: 0, ids: [], after: null },
  hold: null,
}

export function emit() {
  planState.version++
  listeners.forEach((listener) => listener())
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getVersion() {
  return planState.version
}
