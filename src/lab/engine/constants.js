import { BEAD_COLOURS } from '../idle/colours.js'

export const PITCH = 9
export const UNIT = 14
export const SIZE = PITCH - 1
export const HALF = SIZE / 2

export const BRUSH_SIGMA = 4.24 * PITCH
export const DAB_AMOUNT = 0.16
export const HOLD_MS = 2000
export const SCATTER_MS = 1600
export const LIT = 0.3
export const DESTROYED = -1

export const SKIP_SELECTOR = 'a, button, input, select, textarea, label, summary, [role="button"], [data-grid-skip]'
export const BRUSH_SKIP_SELECTOR = '[data-grid-skip]'
export const ZONE_SELECTOR = '[data-grid-zone]'
export const ZONE_ATTRIBUTE = 'data-grid-zone'
export const FIGURE_SELECTOR = '[data-grid-figure]'
export const WAIT_SELECTOR = '[data-grid-wait]'
export const MODAL_SELECTOR = 'dialog[open]'
export const FIGURE_ATTRIBUTE = 'data-grid-figure'
export const WAIT_ATTRIBUTE = 'data-grid-wait'

export const SURFACE = '#FFFFFF'
export const CUT = '#FAFAF8'
export const TONES = ['#C9C9C3', '#8E8E88', '#55554F', '#FF4A1C']
export const BANDS = 6

export const TONE_BASE = 1
export const HEAT_BASE = TONE_BASE + TONES.length
export const OVERLAY_BASE = HEAT_BASE + BANDS
export const BAND_COUNT = OVERLAY_BASE + BEAD_COLOURS.length

export const HEAT_FIELDS = ['heat', 'burn', 'keep']
export const DRAG_PX = 4
