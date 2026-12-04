import { expect, test } from '@playwright/test'
import { frames, open } from './site.js'

const PATH_COUNT = 24
const CELL = 10
const RESTART_MS = 10_000
const SET_WINDOW_MS = 6_000
const SAMPLE_FRAMES = 3
const AWAY = { x: 1270, y: 10 }

function figure(page) {
  return page.getByRole('img', { name: /price paths simulated/ }).first()
}

async function finishedPaths(page) {
  const text = await page.getByText(/^Monte Carlo, \d+ of \d+ paths$/).textContent()
  return parseInt(text.replace('Monte Carlo, ', ''), 10)
}

function startRow(page) {
  return figure(page).evaluate((canvas, cell) => {
    const context = canvas.getContext('2d')
    const drawn = []
    for (let row = 0; row * cell < canvas.height; row++) {
      if (context.getImageData(cell / 2, row * cell + cell / 2, 1, 1).data[3] > 0) drawn.push(row)
    }
    return drawn
  }, CELL)
}

async function waitForNewSet(page) {
  await expect.poll(() => finishedPaths(page), { timeout: RESTART_MS, intervals: [50] }).toBe(0)
}

async function readingsFor(page, milliseconds, stopAt) {
  const start = Date.now()
  const readings = []
  while (Date.now() - start < milliseconds) {
    readings.push(await finishedPaths(page))
    if (readings.at(-1) === stopAt) break
    await frames(page, SAMPLE_FRAMES)
  }
  return readings
}

async function showFigure(page) {
  await open(page, '/project/options-pricing')
  await figure(page).scrollIntoViewIfNeeded()
  await expect(figure(page)).toBeInViewport()
}

test.describe('Monte Carlo figure', () => {
  test('with the pointer away the count climbs in several steps to the full set', async ({ page }) => {
    await showFigure(page)
    await page.mouse.move(AWAY.x, AWAY.y)
    await waitForNewSet(page)
    const readings = await readingsFor(page, SET_WINDOW_MS, PATH_COUNT)
    const steps = [...new Set(readings)].filter((count) => count > 0 && count < PATH_COUNT)
    expect(readings.at(-1)).toBe(PATH_COUNT)
    expect(steps.length).toBeGreaterThan(2)
    expect(readings.every((count, index) => index === 0 || count >= readings[index - 1])).toBe(true)
  })

  test('the pointer resting on the start of the paths knocks them out', async ({ page }) => {
    await showFigure(page)
    await waitForNewSet(page)
    const rows = await startRow(page)
    expect(rows).toHaveLength(1)
    const rect = await figure(page).boundingBox()
    await page.mouse.move(rect.x + CELL / 2, rect.y + rows[0] * CELL + CELL / 2)
    await waitForNewSet(page)
    const readings = await readingsFor(page, SET_WINDOW_MS, PATH_COUNT)
    expect(Math.max(...readings)).toBeLessThan(PATH_COUNT)
  })
})
