import { DESTROYED } from './engine/constants.js'
import { connect, disconnect } from './engine/listeners.js'
import { measure } from './engine/regions.js'
import { createEngineState } from './engine/state.js'
import { resize } from './engine/viewport.js'

function destroy(engine, connection) {
  if (engine.raf) cancelAnimationFrame(engine.raf)
  clearTimeout(engine.idleTimer)
  engine.raf = DESTROYED
  disconnect(connection)
}

export function createEngine(canvas, { reduced }) {
  const engine = createEngineState(canvas, { reduced })
  resize(engine)
  const connection = connect(engine)
  return {
    measure: () => measure(engine),
    destroy: () => destroy(engine, connection),
  }
}
