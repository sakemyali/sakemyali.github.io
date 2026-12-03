const pointer = { x: -9999, y: -9999, active: false }
const listeners = new Set()
const PASSIVE = { passive: true }
let bound = false
let frame = 0

function flush() {
  frame = 0
  listeners.forEach((listener) => listener(pointer))
}

function notify() {
  if (!frame) frame = requestAnimationFrame(flush)
}

function deactivate() {
  pointer.active = false
  notify()
}

function movePointer(event) {
  pointer.x = event.clientX
  pointer.y = event.clientY
  pointer.active = true
  notify()
}

function liftTouch(event) {
  if (event.pointerType !== 'touch') return
  deactivate()
}

function leaveWindow(event) {
  if (event.relatedTarget) return
  deactivate()
}

function bind() {
  if (bound || typeof window === 'undefined') return
  bound = true
  window.addEventListener('pointermove', movePointer, PASSIVE)
  window.addEventListener('pointerdown', movePointer, PASSIVE)
  window.addEventListener('pointerup', liftTouch, PASSIVE)
  window.addEventListener('pointercancel', liftTouch, PASSIVE)
  window.addEventListener('pointerout', leaveWindow, PASSIVE)
  window.addEventListener('blur', deactivate)
  window.addEventListener('scroll', notify, PASSIVE)
  window.addEventListener('resize', notify, PASSIVE)
}

export function getPointer() {
  return pointer
}

export function onPointer(listener) {
  bind()
  listeners.add(listener)
  return () => listeners.delete(listener)
}
