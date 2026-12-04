import { PITCH } from '../../lab/engine/constants.js'
import { reducedMotion } from '../../lib/pixel.js'
import { clearScene, createScene, paintBackdrop, plainRect, sizeScene, veilScene } from './scene.js'
import { lockScroll } from './scrollLock.js'
import { sizedPart, sizeOf } from './useSize.js'

const WIDE = '(min-width: 768px)'

export function createStage(parts) {
  const stage = { ...parts, scene: null, phase: 'idle', animation: null }
  stage.parts = [...parts.dialog.querySelectorAll('[data-window-part]')]
  stage.reveal = (alpha) => revealEach(stage, { frame: alpha, label: alpha, content: alpha, aside: alpha })
  stage.revealEach = (amounts) => revealEach(stage, amounts)
  stage.onResize = () => resizeStage(stage)
  return stage
}

function revealEach(stage, amounts) {
  for (const part of stage.parts) {
    const alpha = amounts[part.dataset.windowPart]
    part.style.opacity = String(alpha)
    part.style.pointerEvents = alpha < 1 ? 'none' : ''
  }
}

function wide() {
  return window.matchMedia(WIDE).matches
}

function alignSeams(stage) {
  const offset = (((PITCH - 1 - window.scrollY) % PITCH) + PITCH) % PITCH
  stage.dialog.style.setProperty('--seam-y', `${offset}px`)
}

function setSolid(stage, on) {
  stage.panel.classList.toggle('bg-page', on)
}

function setInteractive(stage, interactive) {
  for (const part of stage.parts) part.inert = !interactive
}

function measure(stage) {
  stage.from = plainRect(stage.opener)
  stage.wide = wide()
  stage.to = plainRect(stage.wide ? stage.panel : stage.column)
  stage.dims = sizeOf(sizedPart(stage.panel))
  stage.outline = plainRect(stage.dialog.querySelector('[data-window-part="frame"]'))
  veilScene(stage.scene, stage.to)
}

function paintRest(stage) {
  clearScene(stage.scene)
  paintBackdrop(stage.scene, 1)
}

function releaseScene(stage) {
  stage.scene = null
  stage.canvas.width = 0
  stage.canvas.height = 0
}

function resizeStage(stage) {
  if (!stage.scene) return
  try {
    sizeScene(stage.scene)
    if (stage.phase !== 'open') return
    measure(stage)
    paintRest(stage)
  } catch {
    stage.animation?.cancel()
    releaseScene(stage)
  }
}

function settle(stage) {
  stage.phase = 'open'
  stage.animation = null
  setSolid(stage, true)
  stage.reveal(1)
  setInteractive(stage, true)
  if (!stage.dialog.contains(document.activeElement) || document.activeElement === stage.dialog) stage.body.focus({ preventScroll: true })
}

async function buildStage(stage) {
  try {
    stage.scene = createScene(stage.canvas)
    measure(stage)
    if (!reducedMotion()) {
      stage.animation = stage.transition.open(stage)
      await stage.animation.finished
    }
    if (stage.phase !== 'opening') return
    if (stage.scene) paintRest(stage)
  } catch {
    if (stage.phase !== 'opening') return
    releaseScene(stage)
  }
  settle(stage)
}

export function openStage(stage) {
  stage.phase = 'opening'
  stage.unlock = lockScroll(document.documentElement.style)
  setInteractive(stage, false)
  stage.reveal(0)
  setSolid(stage, false)
  try {
    stage.dialog.showModal()
  } catch {
    finishStage(stage)
    return
  }
  alignSeams(stage)
  window.addEventListener('resize', stage.onResize)
  buildStage(stage)
}

function closeAnimation(stage) {
  if (stage.animation) return stage.animation.reverse()
  measure(stage)
  return stage.transition.close(stage)
}

async function playClose(stage) {
  if (!stage.scene || reducedMotion()) return
  setSolid(stage, false)
  stage.animation = closeAnimation(stage)
  await stage.animation.finished
}

export function closeStage(stage) {
  if (stage.phase === 'closing' || stage.phase === 'closed') return
  stage.phase = 'closing'
  setInteractive(stage, false)
  stage.dialog.focus({ preventScroll: true })
  const finish = () => finishStage(stage)
  playClose(stage).then(finish, finish)
}

function stop(stage) {
  stage.phase = 'closed'
  stage.animation?.cancel()
  window.removeEventListener('resize', stage.onResize)
  if (stage.dialog.open) stage.dialog.close()
  stage.unlock()
  releaseScene(stage)
}

export function finishStage(stage) {
  if (stage.phase === 'closed') return
  stop(stage)
  stage.opener.focus({ preventScroll: true })
  stage.onClosed()
}

export function disposeStage(stage) {
  if (stage.phase !== 'closed') stop(stage)
}
