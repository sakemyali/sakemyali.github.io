const REST = '#FFFFFF'

export const HUES = 32
export const LEVELS = 16

function toLinear(channel) {
  if (channel <= 0.04045) return channel / 12.92
  return ((channel + 0.055) / 1.055) ** 2.4
}

function toGamma(channel) {
  if (channel <= 0.0031308) return 12.92 * channel
  return 1.055 * channel ** (1 / 2.4) - 0.055
}

function hexToLab(hex) {
  const r = toLinear(parseInt(hex.slice(1, 3), 16) / 255)
  const g = toLinear(parseInt(hex.slice(3, 5), 16) / 255)
  const b = toLinear(parseInt(hex.slice(5, 7), 16) / 255)
  const l = Math.cbrt(0.4122214708 * r + 0.5363371777 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function labToLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

function inGamut(rgb) {
  return rgb.every((channel) => channel >= -0.0001 && channel <= 1.0001)
}

function polarLab(L, chroma, radians) {
  return [L, chroma * Math.cos(radians), chroma * Math.sin(radians)]
}

function oklch(L, C, h) {
  const radians = (h * Math.PI) / 180
  if (inGamut(labToLinear(polarLab(L, C, radians)))) return polarLab(L, C, radians)
  let low = 0
  let high = C
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2
    if (inGamut(labToLinear(polarLab(L, middle, radians)))) low = middle
    else high = middle
  }
  return polarLab(L, low, radians)
}

function channelToHex(channel) {
  const gamma = toGamma(Math.min(1, Math.max(0, channel)))
  return Math.round(Math.min(1, Math.max(0, gamma)) * 255).toString(16).padStart(2, '0')
}

export function labToHex(lab) {
  return '#' + labToLinear(lab).map(channelToHex).join('')
}

function mix(from, to, amount) {
  return [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount, from[2] + (to[2] - from[2]) * amount]
}

export const PALETTES = [
  {
    key: 'q',
    name: 'Fire',
    note: 'Heat bands, ember violet through crimson and the site orange to a pale core',
    stops: [oklch(0.38, 0.15, 322), oklch(0.52, 0.2, 10), hexToLab('#FF4A1C'), oklch(0.79, 0.16, 68), oklch(0.95, 0.1, 100)],
  },
  {
    key: 'w',
    name: 'Ember',
    note: 'Analogous, violet to the site orange',
    stops: [oklch(0.34, 0.12, 290), oklch(0.44, 0.17, 318), oklch(0.53, 0.2, 345), oklch(0.6, 0.21, 10), oklch(0.64, 0.215, 24), hexToLab('#FF4A1C')],
  },
  {
    key: 'e',
    name: 'Tide',
    note: 'Complementary, deep blue against amber',
    stops: [oklch(0.36, 0.13, 266), oklch(0.5, 0.16, 252), oklch(0.66, 0.11, 225), oklch(0.78, 0.12, 95), oklch(0.72, 0.16, 70), oklch(0.62, 0.18, 48)],
  },
  {
    key: 'r',
    name: 'Prism',
    note: 'Triadic, violet, teal and gold',
    stops: [oklch(0.42, 0.18, 300), oklch(0.55, 0.15, 250), oklch(0.66, 0.12, 195), oklch(0.74, 0.15, 150), oklch(0.82, 0.16, 100)],
  },
]

function hueAt(stops, k) {
  const position = (k / (HUES - 1)) * (stops.length - 1)
  const index = Math.min(stops.length - 2, Math.floor(position))
  return mix(stops[index], stops[index + 1], position - index)
}

export function buildLut(palette) {
  const rest = hexToLab(REST)
  const out = [REST]
  for (let k = 0; k < HUES; k++) {
    const colour = hueAt(palette.stops, k)
    for (let level = 1; level <= LEVELS; level++) out.push(labToHex(mix(rest, colour, level / LEVELS)))
  }
  return out
}

export function swatches(palette) {
  return palette.stops.map(labToHex)
}
