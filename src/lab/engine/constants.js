import { HUES, LEVELS } from '../colour.js'

export const PITCH = 9
export const UNIT = 14
export const SIZE = PITCH - 1
export const HALF = SIZE / 2
export const BASE_SPRING = 8

export const BRUSH_SIGMA = 4.24 * PITCH
export const DAB_AMOUNT = 0.16
export const PUSH_RATE = 17
export const HOLD_MS = 2000
export const SCATTER_MS = 1600
export const REGION_PAD = 4
export const CLEAR_FUZZ = 2.4 * PITCH
export const SHADE_SPEED = 90
export const LIT = 0.3
export const DESTROYED = -1

export const SKIP_SELECTOR = 'a, button, input, select, textarea, label, summary, [role="button"], [data-grid-skip], [data-lab-skip]'
export const TEXT_SELECTOR = '[data-lab-text]'
export const CLEAR_SELECTOR = '[data-field-clear]'
export const FIGURE_SELECTOR = '[data-grid-figure]'
export const WAIT_SELECTOR = '[data-grid-wait]'
export const FIGURE_ATTRIBUTE = 'data-grid-figure'
export const WAIT_ATTRIBUTE = 'data-grid-wait'

export const SURFACE = '#FFFFFF'
export const CUT = '#FAFAF8'
export const TONES = ['#C9C9C3', '#8E8E88', '#55554F', '#FF4A1C']
export const GREYS = ['#F6F6F3', '#EDEDE9', '#E4E4DF', '#DBDBD5', '#D2D2CC', '#C9C9C3']
export const BANDS = 6

export const PLAIN_BAND = 1
export const TONE_BASE = 2 + GREYS.length
export const TINT_BASE = TONE_BASE + TONES.length
export const HEAT_BASE = TINT_BASE + HUES * LEVELS
export const BAND_COUNT = HEAT_BASE + BANDS

export const CLEAR_EDGE = 1
export const CLEAR_FULL = 2

export const HUE_FIXED = 0
export const HUE_FROM_SPEED = 1
export const HUE_FROM_DISTANCE = 2

export const FLOAT_FIELDS = ['ox', 'oy', 'vx', 'vy', 'tx', 'ty', 'px', 'py', 'pvx', 'pvy', 'free', 'wake', 'kickX', 'kickY', 'queuedFree', 'drag', 'hue', 'tint', 'heat', 'burn', 'keep']
