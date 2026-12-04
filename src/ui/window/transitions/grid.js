import { cubicOut, fit, smoothstep } from '../../../lib/motion.js'
import { colours } from '../../../lib/pixel.js'
import { centreOf, clipTo, paintBackdrop, paintSurface, PAGE, play } from '../scene.js'
import { paintFrame } from '../frame.js'
import { addCell, addTile, bandPaths, farthest, fillBands, gridTiles } from '../tiles.js'

const TONES = [colours.mid, colours.pale, colours.faint, PAGE]
const SEAM = '#DDDDD7'
const OPEN = { start: 0, spread: 0.4, jitter: 0.08, grow: 0.16, label: 0.5, labelled: 0.58, seal: 0.54, sealed: 0.64, content: 0.56, end: 0.8 }
const CLOSE_END = 0.6
const FRONT = OPEN.start + (OPEN.jitter + OPEN.grow) / 2
const FRAMED = FRONT + OPEN.spread

function toneOf(age) {
  return Math.min(TONES.length - 1, Math.floor(age * TONES.length))
}

function startOf(tile, reach) {
  return OPEN.start + (tile.distance / reach) * OPEN.spread + (tile.grain + 0.5) * OPEN.jitter
}

function layTiles(scene, tiles, reach, t) {
  const cells = new Path2D()
  const paths = bandPaths(TONES.length)
  for (const tile of tiles) {
    const start = startOf(tile, reach)
    const grown = fit(t, start, start + OPEN.grow)
    if (grown <= 0) continue
    addCell(cells, tile)
    addTile(paths[toneOf(grown)], tile, cubicOut(grown))
  }
  fillBands(scene.context, [SEAM, ...TONES], [cells, ...paths])
}

function drawOpen(stage, plan, t) {
  const { scene, to } = stage
  const radius = plan.reach * fit(t, FRONT, FRAMED)
  paintBackdrop(scene, cubicOut(fit(t, 0, OPEN.spread + OPEN.grow)))
  scene.context.save()
  clipTo(scene.context, to)
  layTiles(scene, plan.tiles, plan.reach, t)
  paintSurface(scene, to, smoothstep(OPEN.seal, OPEN.sealed, t))
  scene.context.restore()
  if (stage.outline.width && t < OPEN.end) paintFrame(scene.context, stage.outline, plan.origin, radius)
  stage.revealEach({ frame: t >= FRAMED ? 1 : 0, label: smoothstep(OPEN.label, OPEN.labelled, t), content: smoothstep(OPEN.content, OPEN.end, t), aside: smoothstep(OPEN.content, OPEN.end, t) })
}

function planFor(stage) {
  const origin = centreOf(stage.from)
  const tiles = gridTiles(stage.to, origin, stage.scene.height)
  return { origin, tiles, reach: farthest(tiles) }
}

function open(stage) {
  const plan = planFor(stage)
  return play(stage, OPEN.end, (t) => drawOpen(stage, plan, t))
}

function close(stage) {
  const plan = planFor(stage)
  return play(stage, CLOSE_END, (t) => drawOpen(stage, plan, OPEN.end * (1 - t / CLOSE_END)))
}

export const gridTransition = { key: 'grid', name: 'Built from the grid', open, close }
