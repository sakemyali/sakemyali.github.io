import { paintBrush } from './brush.js'
import { draw } from './draw.js'
import { paintFigures } from './figures.js'
import { scrollRows, scrollTop, targetBase } from './grid.js'
import { stepTiles } from './motion.js'
import { holdPress } from './press.js'

function isVisible() {
  return document.visibilityState === 'visible'
}

function requestFrame(engine) {
  engine.raf = requestAnimationFrame((now) => frame(engine, now))
}

function keepsRunning(engine, moving, art) {
  return Boolean(moving || engine.grid.effects.length || engine.press || art.live)
}

function frame(engine, now) {
  const { grid } = engine
  engine.raf = 0
  const dt = Math.min(0.05, Math.max(0, (now - engine.last) / 1000))
  engine.last = now
  grid.view.top = scrollTop(engine)
  scrollRows(engine, targetBase(engine))
  if (engine.press && !grid.reduced) holdPress(engine, now, dt)
  if (engine.pointer.inside && !grid.reduced) paintBrush(engine, dt)
  else engine.trail = null
  const moving = stepTiles(grid, dt)
  const art = paintFigures(engine)
  if (moving || engine.dirty || art.changed) draw(engine)
  engine.dirty = false
  if (keepsRunning(engine, moving, art) && isVisible()) requestFrame(engine)
}

export function wake(engine) {
  if (engine.raf || !isVisible()) return
  engine.last = performance.now()
  requestFrame(engine)
}

export function handleVisibility(engine) {
  if (isVisible()) {
    wake(engine)
    return
  }
  if (!engine.raf) return
  cancelAnimationFrame(engine.raf)
  engine.raf = 0
}
