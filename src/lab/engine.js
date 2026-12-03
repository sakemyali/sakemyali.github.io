import { DESTROYED } from './engine/constants.js'
import { connect, disconnect } from './engine/listeners.js'
import { shadesFor } from './engine/look.js'
import { wake } from './engine/loop.js'
import { switchVariant } from './engine/press.js'
import { measure } from './engine/regions.js'
import { createEngineState } from './engine/state.js'
import { resize } from './engine/viewport.js'

function setPalette(engine, palette) {
  engine.look = shadesFor(palette)
  engine.dirty = true
  wake(engine)
}

function setVariant(engine, variant) {
  switchVariant(engine, variant)
  wake(engine)
}

function destroy(engine, connection) {
  if (engine.raf) cancelAnimationFrame(engine.raf)
  clearTimeout(engine.idleTimer)
  engine.raf = DESTROYED
  disconnect(connection)
}

export function createEngine(canvas, { variant, palette, reduced, page = false }) {
  const engine = createEngineState(canvas, { variant, palette, reduced, page })
  resize(engine)
  const connection = connect(engine)
  return {
    setVariant: (next) => setVariant(engine, next),
    setPalette: (next) => setPalette(engine, next),
    measure: () => measure(engine),
    destroy: () => destroy(engine, connection),
  }
}
