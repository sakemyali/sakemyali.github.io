import { allocateTiles, scrollTop } from './grid.js'
import { measure } from './regions.js'

export function resize(engine) {
  const { canvas, grid } = engine
  engine.dpr = Math.min(window.devicePixelRatio || 1, 2)
  grid.width = document.documentElement.clientWidth
  grid.height = document.documentElement.clientHeight
  grid.view.top = scrollTop(engine)
  canvas.width = Math.round(grid.width * engine.dpr)
  canvas.height = Math.round(grid.height * engine.dpr)
  allocateTiles(engine)
  measure(engine)
}
