import { expect, test } from 'vitest'
import { REVEAL_TRAVEL, nextReveal, travelAfter } from '../../src/ui/useTopbarReveal.js'

const HEIGHT = 60

test('travel adds up in one direction and restarts when the direction flips', () => {
  expect(travelAfter(0, 3)).toBe(3)
  expect(travelAfter(3, 4)).toBe(7)
  expect(travelAfter(7, -2)).toBe(-2)
  expect(travelAfter(-2, 0)).toBe(-2)
})

test('the bar stays in place at the top and while it is still partly in view', () => {
  expect(nextReveal('shown', 0, -REVEAL_TRAVEL, HEIGHT)).toBe('rest')
  expect(nextReveal('rest', HEIGHT, REVEAL_TRAVEL, HEIGHT)).toBe('rest')
  expect(nextReveal('rest', HEIGHT - 10, -REVEAL_TRAVEL, HEIGHT)).toBe('rest')
  expect(nextReveal('shown', 32, REVEAL_TRAVEL, HEIGHT)).toBe('rest')
})

test('scrolling down past the bar parks it out of view without a slide', () => {
  expect(nextReveal('rest', HEIGHT + 1, 1, HEIGHT)).toBe('away')
  expect(nextReveal('away', 900, REVEAL_TRAVEL * 4, HEIGHT)).toBe('away')
})

test('a few pixels of upward travel show it and the same downward travel hides it', () => {
  expect(nextReveal('away', 900, -(REVEAL_TRAVEL - 1), HEIGHT)).toBe('away')
  expect(nextReveal('away', 900, -REVEAL_TRAVEL, HEIGHT)).toBe('shown')
  expect(nextReveal('shown', 900, REVEAL_TRAVEL - 1, HEIGHT)).toBe('shown')
  expect(nextReveal('shown', 900, REVEAL_TRAVEL, HEIGHT)).toBe('hidden')
  expect(nextReveal('hidden', 20, -REVEAL_TRAVEL, HEIGHT)).toBe('shown')
})
