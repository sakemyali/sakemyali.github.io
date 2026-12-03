import { colours } from '../../lib/pixel.js'

export const INK = colours.ink
export const PAGE = '#FFFFFF'
export const ACCENT = colours.accent
export const MONO = '12px "Geist Mono", ui-monospace, monospace'
export const NAME_FONT = '11px "Geist Mono", ui-monospace, monospace'

export const FIRST = {
  fontWait: 0.5,
  giveUp: 3,
  enter: 0.25,
  move: 0.36,
  moveFar: 0.7,
  moveDist: 3000,
  press: 0.12,
  drag: 0.62,
  typeChar: 0.0625,
  typeJitter: 0.0075,
  rest: 0.2,
  anchor: 0.3,
  pen: 0.5,
  penFar: 0.9,
  sample: 0.32,
  flood: 0.42,
  nudge: 0.45,
  settle: 0.15,
  self: 0.3,
  selfGap: 0.1,
  fill: 0.45,
  fillGap: 0.15,
  fade: 0.35,
  exit: 0.4,
  skip: 0.2,
  parts: 8,
  extra: 2,
  total: 5.6,
}

export const ROUTE = { self: 0.22, selfSpread: 0.16, selfGap: 0.04, fillAt: 0.24, fill: 0.3, fillSpread: 0.18, fillGap: 0.05, fade: 0.25 }

export const PARTS = '[data-part], h1, h2, h3, p, nav, hr, figure, [data-grid-figure], canvas:not(.notch-cells), .notch:not(.notch-tag), button, li'
export const GRID = '[data-grid-figure]'
export const FIGURES = '[data-grid-figure], figure, canvas:not(.notch-cells)'
export const BUTTONS = '.notch:not(.notch-tag), button'

export const NEVER = 1e9

export const PREFER = ['typebox', 'nudge', 'paint', 'pen', 'typeclick', 'frame']

export const FRESH_ONLY = ['typebox', 'nudge', 'frame']

export const CREW = [
  { name: 'Ink', colour: INK },
  { name: 'Ember', colour: ACCENT },
  { name: 'Stone', colour: colours.dark },
]
