import { reducedMotion } from '../../lib/pixel.js'

const SEEK_TRIES = 120

function scrollBehavior() {
  return reducedMotion() ? 'auto' : 'smooth'
}

export function seekHash(hash, settled) {
  const seek = { id: hash.slice(1), tries: 0, frame: 0, cancelled: false }
  const begin = () => seekStep(seek)
  if (settled) settled.then(begin, begin)
  else begin()
  return () => {
    seek.cancelled = true
    cancelAnimationFrame(seek.frame)
  }
}

function seekStep(seek) {
  if (seek.cancelled) return
  const target = document.getElementById(seek.id)
  if (target) {
    target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
    return
  }
  if (seek.tries++ < SEEK_TRIES) seek.frame = requestAnimationFrame(() => seekStep(seek))
}

export function skipToContent(event) {
  const main = document.getElementById('content')
  if (!main) return
  event.preventDefault()
  main.focus({ preventScroll: true })
  main.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
}

export function centreOn(element) {
  const rect = element.getBoundingClientRect()
  window.scrollTo(0, Math.max(0, window.scrollY + rect.top - (window.innerHeight - rect.height) / 2))
}

export function isOnScreen(element) {
  const rect = element.getBoundingClientRect()
  return rect.bottom > 0 && rect.top < window.innerHeight && rect.height > 0
}
