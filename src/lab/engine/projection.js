function shakeOffset(shake, dpr) {
  if (shake <= 0) return 0
  return Math.round((Math.random() - 0.5) * 2 * shake * dpr)
}

export function projectionFor(engine) {
  const { grid, dpr } = engine
  return {
    dpr,
    hair: Math.max(1, Math.round(dpr)),
    shakeX: shakeOffset(grid.shake, dpr),
    shakeY: shakeOffset(grid.shake, dpr),
    lift: Math.round(grid.view.top * dpr),
  }
}

export function screenX(projection, x) {
  return Math.round(x * projection.dpr) + projection.shakeX
}

export function screenY(projection, y) {
  return Math.round(y * projection.dpr) - projection.lift + projection.shakeY
}
