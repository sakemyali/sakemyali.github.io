import { FIGURE_SELECTOR } from './constants.js'

export function isSkipArea(target, selector) {
  if (!(target instanceof Element) || target.closest(FIGURE_SELECTOR)) return false
  return Boolean(target.closest(selector))
}
