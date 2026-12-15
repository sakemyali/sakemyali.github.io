import { paintBrush } from './brush.js'
import { draw } from './draw.js'
import { paintFigures } from './figures.js'
import { scrollRows, scrollTop, targetBase } from './grid.js'
import { holdPress } from './press.js'
import { paintAmbient } from '../ambient/layer.js'
import { stepIdle } from '../idle/schedule.js'
import { stepTiles } from './step.js'
import { isTrailOff } from './trail.js'

function isVisible() {
  return document.visibilityState === 'visible'
}

function requestFrame(engine) {
  engine.raf = requestAnimationFrame((now) => frame(engine, now))
}

function brushes(engine) {
  const { pointer } = engine
  return pointer.inside && !pointer.skipped && !engine.grid.reduced && !isTrailOff()
}

function keepsRunning(engine, active, live, fighting) {
  return Boolean(active || engine.grid.effects.length || engine.press || live || fighting)
}

function frame(engine, now) {
  const { grid } = engine
  engine.raf = 0
  const dt = Math.min(0.05, Math.max(0, (now - engine.last) / 1000))
  engine.last = now
  grid.view.top = scrollTop()
  scrollRows(engine, targetBase(engine))
  if (engine.press) holdPress(engine, now, dt)
  if (brushes(engine)) paintBrush(engine)
  else engine.trail = null
  const fighting = stepIdle(engine, now, dt)
  const active = stepTiles(grid, dt)
  const art = paintFigures(engine, dt)
  const field = paintAmbient(engine, now)
  if (active || engine.dirty || art.changed || field.changed) draw(engine)
  engine.dirty = false
  if (keepsRunning(engine, active, art.live || field.live, fighting) && isVisible()) requestFrame(engine)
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
