import { expect, test } from 'vitest'
import { MEANS, meanAt, REFERENCE, SECONDS, SETUP_SECONDS } from '../../src/figures/settling/means.js'

test('the running mean is the mean of the pricings done by then, and the end shows every pricing', () => {
  for (const [name, means] of Object.entries(MEANS)) expect(meanAt(name, SECONDS)).toBe(means.at(-1))
  expect(meanAt('plain', 0)).toBeNull()
  expect(meanAt('plain', SECONDS)).toMatchObject({ count: 200 })
  expect(MEANS.plain.at(-1).error).toBeCloseTo(0.0116487 / Math.sqrt(200), 6)
})

test('the caption holds: at the end the classical and network means are within their errors', () => {
  const [classical, network] = ['classical', 'network'].map((name) => MEANS[name].at(-1))
  expect(Math.abs(classical.offset - network.offset)).toBeLessThan(Math.hypot(classical.error, network.error))
  expect(REFERENCE).toBeCloseTo(5.48143, 5)
  expect(SETUP_SECONDS).toBeGreaterThan(SECONDS)
})
