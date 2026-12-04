import { BAND_COUNT } from './constants.js'
import { createGrid } from './grid.js'
import { shadesFor } from './look.js'

export function createEngineState(canvas, { variant, palette, reduced, page }) {
  const engine = {
    canvas,
    context: canvas.getContext('2d'),
    page,
    born: performance.now(),
    variant,
    look: shadesFor(palette),
    grain: new Float32Array(0),
    reveal: new Float32Array(0),
    figureTone: new Uint8Array(0),
    overlay: new Uint8Array(0),
    ambient: new Float32Array(0),
    heroArea: null,
    instances: new WeakMap(),
    figures: [],
    trail: null,
    waits: new WeakMap(),
    dpr: 1,
    raf: 0,
    last: 0,
    dirty: true,
    press: null,
    counts: new Int32Array(BAND_COUNT),
    starts: new Int32Array(BAND_COUNT),
    order: new Int32Array(0),
    bucket: new Int32Array(0),
    pointer: { x: -1e4, y: -1e4, inside: false, skipped: false, held: false, activeAt: 0 },
    fighter: null,
    beads: { sprites: [], particles: [] },
    glows: [],
    idleEffects: [],
    idleBusy: false,
    spentAt: -1,
    idleTimer: 0,
  }
  engine.grid = createGrid(reduced)
  return engine
}
