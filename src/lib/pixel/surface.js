import { getPointer, onPointer } from '../pointer.js'
import { reducedMotion } from './reducedMotion.js'

export function createPointer() {
  return { x: -1, y: -1, col: -1, row: -1, inside: false, down: false }
}

export function createSurface(canvas, drawRef, pointer, cell, animate) {
  const surface = {
    canvas,
    context: canvas.getContext('2d'),
    drawRef,
    pointer,
    cell,
    still: !animate || reducedMotion(),
    born: performance.now(),
    width: 0,
    height: 0,
    dpr: 1,
    frame: 0,
    visible: false,
    draw: null,
  }
  surface.draw = () => drawFrame(surface)
  return surface
}

function locatePointer(surface) {
  const { canvas, pointer, cell } = surface
  const rect = canvas.getBoundingClientRect()
  const screenPointer = getPointer()
  pointer.x = screenPointer.x - rect.left
  pointer.y = screenPointer.y - rect.top
  pointer.inside = screenPointer.active && pointer.x >= 0 && pointer.y >= 0 && pointer.x < rect.width && pointer.y < rect.height
  pointer.col = Math.floor(pointer.x / cell)
  pointer.row = Math.floor(pointer.y / cell)
}

function drawFrame(surface) {
  const { context, dpr, width, height, cell } = surface
  surface.frame = 0
  locatePointer(surface)
  context.setTransform(dpr, 0, 0, dpr, 0, 0)
  context.clearRect(0, 0, width, height)
  surface.drawRef.current(context, {
    width,
    height,
    cols: Math.ceil(width / cell),
    rows: Math.ceil(height / cell),
    cell,
    time: (performance.now() - surface.born) / 1000,
    pointer: surface.pointer,
  })
  if (surface.visible && !surface.still) surface.frame = requestAnimationFrame(surface.draw)
}

function requestDraw(surface) {
  if (!surface.frame && surface.visible) surface.frame = requestAnimationFrame(surface.draw)
}

function resize(surface) {
  const { canvas } = surface
  const rect = canvas.getBoundingClientRect()
  surface.dpr = Math.min(window.devicePixelRatio || 1, 2)
  surface.width = rect.width
  surface.height = rect.height
  canvas.width = Math.max(1, Math.round(surface.width * surface.dpr))
  canvas.height = Math.max(1, Math.round(surface.height * surface.dpr))
  if (surface.frame) cancelAnimationFrame(surface.frame)
  drawFrame(surface)
}

function updateVisibility(surface, entry) {
  surface.visible = entry.isIntersecting
  if (surface.visible) {
    requestDraw(surface)
    return
  }
  if (!surface.frame) return
  cancelAnimationFrame(surface.frame)
  surface.frame = 0
}

function followPointer(surface) {
  if (!surface.still) return
  const wasInside = surface.pointer.inside
  locatePointer(surface)
  if (wasInside || surface.pointer.inside) requestDraw(surface)
}

function press(surface, event) {
  const rect = surface.canvas.getBoundingClientRect()
  const inside = event.clientX >= rect.left && event.clientX < rect.right && event.clientY >= rect.top && event.clientY < rect.bottom
  if (!inside) return
  surface.pointer.down = true
  requestDraw(surface)
}

function release(surface) {
  if (!surface.pointer.down) return
  surface.pointer.down = false
  requestDraw(surface)
}

export function startSurface(surface) {
  const resizeObserver = new ResizeObserver(() => resize(surface))
  resizeObserver.observe(surface.canvas)
  const visibilityObserver = new IntersectionObserver(([entry]) => updateVisibility(surface, entry))
  visibilityObserver.observe(surface.canvas)
  const stopFollowing = onPointer(() => followPointer(surface))
  const onDown = (event) => press(surface, event)
  const onUp = () => release(surface)
  window.addEventListener('pointerdown', onDown)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)

  return () => {
    if (surface.frame) cancelAnimationFrame(surface.frame)
    resizeObserver.disconnect()
    visibilityObserver.disconnect()
    stopFollowing()
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
  }
}
