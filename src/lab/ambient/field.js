export function baseField(u, v, t) {
  const wu = u + 0.07 * Math.sin(v * 2.9 + t * 0.05)
  const wv = v + 0.07 * Math.sin(u * 2.3 - t * 0.04)
  const sum =
    Math.sin(wu * 5.3 + t * 0.11) +
    Math.sin(wv * 4.1 - t * 0.08) +
    Math.sin((wu + wv) * 3.6 + t * 0.06) +
    Math.sin((wu - 0.6 * wv) * 7.4 - t * 0.14)
  return (sum + 4) / 8
}

export function coreField(u, v, t) {
  return Math.pow(Math.max(0, Math.sin(u * 21 + t * 0.12) * Math.sin(v * 17 - t * 0.1)), 6)
}

export function shimmer(col, row, t) {
  return 0.04 * Math.sin(col * 0.7 + row * 0.9 + t * 1.5)
}
