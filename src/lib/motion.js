export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

export const linear = (t) => t
export const cubicOut = (t) => 1 - (1 - t) ** 3
export const cubicInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const sineOut = (t) => Math.sin((t * Math.PI) / 2)
export const backOut = (t, s = 1.70158) => {
  const u = t - 1
  return u * u * ((s + 1) * u + s) + 1
}
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

export function fit(x, a, b, from = 0, to = 1, ease = linear) {
  return from + ease(clamp((x - a) / (b - a))) * (to - from)
}

export const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)'
export const CUBIC_OUT = 'cubic-bezier(0.33, 1, 0.68, 1)'
