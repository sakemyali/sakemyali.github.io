export function createStage(canvas) {
  const stage = { canvas, context: canvas.getContext('2d'), width: 0, height: 0, ratio: 1 }
  stage.onResize = () => resizeStage(stage)
  resizeStage(stage)
  window.addEventListener('resize', stage.onResize)
  return stage
}

function resizeStage(stage) {
  stage.ratio = Math.min(window.devicePixelRatio || 1, 2)
  stage.width = window.innerWidth
  stage.height = window.innerHeight
  stage.canvas.width = Math.round(stage.width * stage.ratio)
  stage.canvas.height = Math.round(stage.height * stage.ratio)
}

export function clearStage(stage) {
  const { context } = stage
  context.setTransform(stage.ratio, 0, 0, stage.ratio, 0, 0)
  context.clearRect(0, 0, stage.width, stage.height)
  context.globalAlpha = 1
}

export function disposeStage(stage) {
  window.removeEventListener('resize', stage.onResize)
}
