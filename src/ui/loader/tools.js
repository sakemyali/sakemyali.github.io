import { colours } from '../../lib/pixel.js'
import { ACCENT, INK } from './constants.js'

const ARROW = 'M0 0V16L4 12.5L6.8 18.6L9.4 17.4L6.7 11.6H11.6Z'

export const TOOLS = [
  { key: 'select', label: 'Select', box: '-4 -2 20 22', hot: [0, 0], fill: ARROW },
  {
    key: 'move',
    label: 'Move',
    box: '-2 -2 24 24',
    hot: [0, 0],
    fill: ARROW,
    line: 'M15 9V19M10 14H20M13.5 10.5L15 9L16.5 10.5M13.5 17.5L15 19L16.5 17.5M11.5 12.5L10 14L11.5 15.5M18.5 12.5L20 14L18.5 15.5',
  },
  { key: 'marquee', label: 'Frame', box: '-10 -10 26 26', hot: [0, 0], line: 'M0 -8V-2M0 2V8M-8 0H-2M2 0H8M6 6H8.5M11.5 6H14V8.5M14 11.5V14H11.5M8.5 14H6V11.5M6 8.5V6' },
  { key: 'type', label: 'Type', box: '-10 -10 20 20', hot: [0, 0], line: 'M-3.5 -9H3.5M-3.5 9H3.5M0 -9V9M-2 0H2' },
  { key: 'pen', label: 'Pen', box: '-2 -2 21 21', hot: [0, 0], fill: 'M0 0L9 3L13 8L8 13L3 9ZM10.5 14.5L14.5 10.5L17.5 13.5L13.5 17.5Z', cut: 'M0.8 0.8L5.6 5.6' },
  { key: 'bucket', label: 'Fill', box: '-1 -3 21 21', hot: [2, 15], fill: 'M5 8.5L11 2.5L18 9.5L12 15.5ZM2 9C0.4 11.6 0.2 15 2 15C3.8 15 3.6 11.6 2 9Z', line: 'M7.5 6Q10.5 -2.5 16 3.5' },
  { key: 'dropper', label: 'Eyedropper', box: '-2 -1 20 20', hot: [0, 16], fill: 'M0 16L1.5 12.5L9 5L11 7L3.5 14.5ZM9.8 4.2L12.5 1.5C13.7 0.3 16.7 3.3 15.5 4.5L12.8 7.2Z' },
]

export const SWATCHES = [
  { key: 'ink', colour: INK },
  { key: 'pale', colour: colours.pale },
  { key: 'accent', colour: ACCENT },
]
