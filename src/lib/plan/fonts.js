import { emit, planState } from './store.js'

function markFontsReady() {
  planState.fonts = true
  emit()
}

if (typeof document !== 'undefined' && document.fonts) {
  document.fonts.ready.then(markFontsReady)
} else {
  planState.fonts = true
}

export function fontsReady() {
  return planState.fonts
}
