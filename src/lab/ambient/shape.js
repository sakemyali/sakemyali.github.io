import { cellHash } from './hash.js'

export function smoothstep(from, to, x) {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return k * k * (3 - 2 * k)
}

function cover(u, v) {
  const right = smoothstep(0.48, 1.0, u) * (0.75 + 0.25 * v)
  const low = smoothstep(0.62, 0.84, v) * (0.25 + 0.75 * u)
  return Math.max(right, low)
}

function bottomFade(v, col) {
  const ragged = 0.05 * Math.sin(col * 0.31) + (cellHash(col, 0) - 0.5) * 0.02
  return 1 - smoothstep(0.74, 1.02, v + ragged)
}

export function presence(u, v, col) {
  return cover(u, v) * bottomFade(v, col)
}

export function islandAt(u, v, t) {
  return (Math.sin(u * 9.1 + v * 3.3 + t * 0.07) * Math.sin(v * 8.3 - u * 2.1 - t * 0.05) + 1) / 2
}
