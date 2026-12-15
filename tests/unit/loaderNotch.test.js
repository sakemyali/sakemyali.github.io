import { expect, test } from 'vitest'
import { notchCorners } from '../../src/ui/loader/geometry.js'

const RECT = { left: 100, top: 50, right: 167, bottom: 90 }

function holds(points, x, y) {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]
    const [xj, yj] = points[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

test('the notched outline keeps the middle and the edge centres and leaves the four corners out', () => {
  const points = notchCorners(RECT, 5)
  expect(points).toHaveLength(20)
  expect(holds(points, 133, 70)).toBe(true)
  expect(holds(points, 133, 51)).toBe(true)
  expect(holds(points, 101, 70)).toBe(true)
  for (const [x, y] of [[102, 52], [165, 52], [102, 88], [165, 88], [107, 53], [103, 57]]) expect(holds(points, x, y)).toBe(false)
  expect(holds(points, 107, 57)).toBe(true)
})
