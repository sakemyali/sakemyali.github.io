import { animate } from './animation.js'
import { paintVeil } from './veil.js'

export const PAGE = '#FFFFFF'

export function createScene(canvas) {
  const scene = { canvas, context: canvas.getContext('2d'), veil: document.createElement('canvas'), width: 0, height: 0, ratio: 1 }
  sizeScene(scene)
  return scene
}

export function veilScene(scene, rect) {
  scene.veil.width = scene.canvas.width
  scene.veil.height = scene.canvas.height
  paintVeil(scene, rect)
}

export function sizeScene(scene) {
  scene.ratio = Math.min(window.devicePixelRatio || 1, 2)
  scene.width = scene.canvas.clientWidth
  scene.height = scene.canvas.clientHeight
  scene.canvas.width = Math.round(scene.width * scene.ratio)
  scene.canvas.height = Math.round(scene.height * scene.ratio)
}

export function clearScene(scene) {
  const { context } = scene
  context.setTransform(scene.ratio, 0, 0, scene.ratio, 0, 0)
  context.globalAlpha = 1
  context.clearRect(0, 0, scene.width, scene.height)
}

export function paintBackdrop(scene, amount) {
  if (amount <= 0.003) return
  const { context } = scene
  context.globalAlpha = amount
  context.drawImage(scene.veil, 0, 0, scene.width, scene.height)
  context.globalAlpha = 1
}

export function paintSurface(scene, rect, alpha) {
  if (alpha <= 0.003) return
  const { context } = scene
  context.globalAlpha = alpha
  context.fillStyle = PAGE
  context.fillRect(rect.left, rect.top, rect.width, rect.height)
  context.globalAlpha = 1
}

export function plainRect(element) {
  const { left, top, right, bottom, width, height } = element.getBoundingClientRect()
  return { left, top, right, bottom, width, height }
}

export function centreOf(rect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

export function lerpRect(from, to, amount) {
  const left = from.left + (to.left - from.left) * amount
  const top = from.top + (to.top - from.top) * amount
  const right = from.right + (to.right - from.right) * amount
  const bottom = from.bottom + (to.bottom - from.bottom) * amount
  return { left, top, right, bottom, width: right - left, height: bottom - top }
}

export function clipTo(context, rect) {
  context.beginPath()
  context.rect(rect.left, rect.top, rect.width, rect.height)
  context.clip()
}

export function play(stage, duration, draw) {
  return animate((time) => {
    clearScene(stage.scene)
    draw(time)
  }, 0, duration)
}
