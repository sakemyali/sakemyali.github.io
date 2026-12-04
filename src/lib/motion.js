export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))

export const linear = (t) => t
export const cubicOut = (t) => 1 - (1 - t) ** 3
export const cubicInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

export function smoothstep(edgeStart, edgeEnd, value) {
  const t = clamp((value - edgeStart) / (edgeEnd - edgeStart))
  return t * t * (3 - 2 * t)
}

export function fit(value, start, end, from = 0, to = 1, ease = linear) {
  return from + ease(clamp((value - start) / (end - start))) * (to - from)
}
