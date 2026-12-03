import { emit, planState } from './store.js'

export function startIntro(at, kind) {
  planState.intro = { at, kind, id: planState.intro.id + 1 }
  emit()
}

export function getIntro() {
  return planState.intro
}
