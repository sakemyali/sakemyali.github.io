import { expect, test } from 'vitest'
import { drawSettling, METHOD_COLOURS } from '../../src/figures/settling/drawSettling.js'
import { MEANS, meanAt, REFERENCE, REFERENCE_ERROR, SECONDS, SETUP_SECONDS } from '../../src/figures/settling/means.js'
import { colours } from '../../src/lib/pixel.js'

test('the running mean is the mean of the pricings done by then, and the end shows every pricing', () => {
  for (const [name, means] of Object.entries(MEANS)) expect(meanAt(name, SECONDS)).toBe(means.at(-1))
  expect(meanAt('plain', 0)).toBeNull()
  expect(meanAt('plain', SECONDS)).toMatchObject({ count: 200 })
  expect(MEANS.plain.at(-1).error).toBeCloseTo(0.0116487 / Math.sqrt(200), 6)
})

test('between two pricings the mean is the one of the last finished pricing', () => {
  const [, second, third] = MEANS.network
  expect(meanAt('network', (second.time + third.time) / 2)).toBe(second)
})

test('the caption holds: the standard errors end about equal, and the reference has about half of them', () => {
  const [classical, network] = ['classical', 'network'].map((name) => MEANS[name].at(-1))
  expect(network.error / classical.error).toBeCloseTo(1, 1)
  expect(Math.abs(network.offset)).toBeLessThan(network.error)
  expect(REFERENCE).toBeCloseTo(5.48143, 5)
  expect(REFERENCE_ERROR / network.error).toBeCloseTo(0.5, 1)
  expect(SETUP_SECONDS).toBeCloseTo(18.1, 1)
})

test('a mean above the reference is drawn above the line, in its own colour', () => {
  const cells = []
  const words = []
  const context = { clearRect() {}, fillText(text) { words.push(text) }, fillRect(x, y) { cells.push({ x, y, colour: this.fillStyle }) } }
  drawSettling(context, { width: 560, height: 296 }, { names: ['classical', 'network'], reach: 0.0004, clock: SECONDS, cell: 8 })
  expect(words).toEqual(['+0.0004 from reference', '−0.0004 from reference'])
  const last = Math.max(...cells.map((one) => one.x))
  const rowOf = (colour) => cells.find((one) => one.x === last && one.colour === colour).y
  expect(rowOf(METHOD_COLOURS.classical)).toBeLessThan(rowOf(colours.pale))
  expect(rowOf(METHOD_COLOURS.network)).toBe(rowOf(colours.pale))
})

test('the small version leaves out the axis words, which do not fit', () => {
  const words = []
  const context = { clearRect() {}, fillRect() {}, fillText: (text) => words.push(text) }
  drawSettling(context, { width: 168, height: 126 }, { names: ['plain', 'classical'], reach: 0.004, clock: SECONDS, cell: 5, small: true })
  expect(words).toEqual([])
})
