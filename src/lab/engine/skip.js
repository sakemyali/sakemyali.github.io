import { FIGURE_SELECTOR, MODAL_SELECTOR } from './constants.js'

export function isSkipArea(target, selector) {
  if (!(target instanceof Element)) return false
  if (target.closest(MODAL_SELECTOR)) return true
  if (target.closest(FIGURE_SELECTOR)) return false
  return Boolean(target.closest(selector))
}
