const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

export function hexToLab(hex) {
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

const inGamut = (rgb) => rgb.every((c) => c >= -0.0001 && c <= 1.0001)

export function oklch(L, C, h) {
  const rad = (h * Math.PI) / 180
  let lo = 0
  let hi = C
  const at = (c) => [L, c * Math.cos(rad), c * Math.sin(rad)]
  if (inGamut(labToLinear(at(C)))) return at(C)
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (inGamut(labToLinear(at(mid)))) lo = mid
    else hi = mid
  }
  return at(lo)
}

export function labToHex(lab) {
  return (
    '#' +
    labToLinear(lab)
      .map((c) => Math.round(Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, c))))) * 255).toString(16).padStart(2, '0'))
      .join('')
  )
}

const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]

export const REST = '#FFFFFF'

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

export const HUES = 32
export const LEVELS = 16

export function buildLut(palette) {
  const rest = hexToLab(REST)
  const stops = palette.stops
  const out = [REST]
  for (let k = 0; k < HUES; k++) {
    const pos = (k / (HUES - 1)) * (stops.length - 1)
    const i = Math.min(stops.length - 2, Math.floor(pos))
    const colour = mix(stops[i], stops[i + 1], pos - i)
    for (let a = 1; a <= LEVELS; a++) out.push(labToHex(mix(rest, colour, a / LEVELS)))
  }
  return out
}

export const swatches = (palette) => palette.stops.map(labToHex)

export function lighten(lab, enough) {
  const white = hexToLab('#FFFFFF')
  for (let t = 0; t < 1; t += 0.02) {
    const hex = labToHex(mix(lab, white, t))
    if (enough(hex)) return hex
  }
  return '#FFFFFF'
}
