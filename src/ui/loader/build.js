export function settle(el, value, after) {
  el.dataset.build = value
  delete el.dataset.gridWait
  setTimeout(() => clearSettled(el, value), after)
}

function clearSettled(el, value) {
  if (el.dataset.build === value) delete el.dataset.build
}

export function releaseGridWaits() {
  document.querySelectorAll('[data-grid-wait]').forEach((el) => delete el.dataset.gridWait)
}
