const pointer = { x: -9999, y: -9999, active: false }
const listeners = new Set()
let bound = false
let raf = 0

function flush() {
  raf = 0
  listeners.forEach((fn) => fn(pointer))
}

function notify() {
  if (!raf) raf = requestAnimationFrame(flush)
}

function bind() {
  if (bound || typeof window === 'undefined') return
  bound = true
  const move = (e) => {
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.active = true
    notify()
  }
  const lift = (e) => {
    if (e.pointerType !== 'touch') return
    pointer.active = false
    notify()
  }
  const out = (e) => {
    if (e.relatedTarget) return
    pointer.active = false
    notify()
  }
  window.addEventListener('pointermove', move, { passive: true })
  window.addEventListener('pointerdown', move, { passive: true })
  window.addEventListener('pointerup', lift, { passive: true })
  window.addEventListener('pointercancel', lift, { passive: true })
  window.addEventListener('pointerout', out, { passive: true })
  window.addEventListener('blur', () => {
    pointer.active = false
    notify()
  })
  window.addEventListener('scroll', notify, { passive: true })
  window.addEventListener('resize', notify, { passive: true })
}

export function getPointer() {
  return pointer
}

export function onPointer(fn) {
  bind()
  listeners.add(fn)
  return () => listeners.delete(fn)
}
