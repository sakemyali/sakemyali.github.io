import { expect, test } from '@playwright/test'
import { open } from './site.js'

const PATH_COUNT = 24
const CELL = 10
const RESTART_MS = 10_000
const SET_WINDOW_MS = 6_000
const START_CELL_MS = 2_000
const AWAY = { x: 1270, y: 10 }

function figure(page) {
  return page.getByRole('img', { name: /price paths simulated/ }).first()
}

function readout(page) {
  return page.getByText(/^Monte Carlo, \d+ of \d+ paths$/)
}

function startRows(page) {
  return figure(page).evaluate((canvas, cell) => {
    const context = canvas.getContext('2d')
    const drawn = []
    for (let row = 0; row * cell < canvas.height; row++) {
      if (context.getImageData(cell / 2, row * cell + cell / 2, 1, 1).data[3] > 0) drawn.push(row)
    }
    return drawn
  }, CELL)
}

async function waitForStartCell(page) {
  await expect.poll(() => startRows(page), { timeout: START_CELL_MS, intervals: [16] }).toHaveLength(1)
  return (await startRows(page))[0]
}

function watchCounts(page, { fromReset, until, window }) {
  return readout(page).evaluate(
    (label, { waitForReset, full, restartLimit, windowLimit }) =>
      new Promise((done, fail) => {
        const counts = []
        const readCount = () => parseInt(label.textContent.replace('Monte Carlo, ', ''), 10)
        let restartTimer = null
        let windowTimer = null
        const finish = () => {
          observer.disconnect()
          clearTimeout(restartTimer)
          clearTimeout(windowTimer)
          done(counts)
        }
        const begin = () => {
          clearTimeout(restartTimer)
          windowTimer = setTimeout(finish, windowLimit)
        }
        const record = () => {
          const count = readCount()
          if (!counts.length && count !== 0) return
          if (!counts.length) begin()
          if (counts.at(-1) !== count) counts.push(count)
          if (count === full) finish()
        }
        const observer = new MutationObserver(record)
        observer.observe(label, { childList: true, characterData: true, subtree: true })
        if (waitForReset) {
          restartTimer = setTimeout(() => {
            observer.disconnect()
            fail(new Error(`no new set started within ${restartLimit} ms`))
          }, restartLimit)
          return
        }
        counts.push(readCount())
        begin()
        if (counts[0] === full) finish()
      }),
    { waitForReset: fromReset, full: until, restartLimit: RESTART_MS, windowLimit: window },
  )
}

function nextReset(page) {
  return watchCounts(page, { fromReset: true, until: 0, window: 0 })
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
    const counts = await watchCounts(page, { fromReset: true, until: PATH_COUNT, window: SET_WINDOW_MS })
    const steps = counts.filter((count) => count > 0 && count < PATH_COUNT)
    expect(counts[0]).toBe(0)
    expect(counts.at(-1)).toBe(PATH_COUNT)
    expect(steps.length).toBeGreaterThan(2)
    expect(counts.every((count, index) => index === 0 || count > counts[index - 1])).toBe(true)
  })

  test('the pointer resting on the start of the paths changes nothing and every path finishes', async ({ page }) => {
    await showFigure(page)
    await nextReset(page)
    const row = await waitForStartCell(page)
    const rect = await figure(page).boundingBox()
    await page.mouse.move(rect.x + CELL / 2, rect.y + row * CELL + CELL / 2)
    const counts = await watchCounts(page, { fromReset: false, until: PATH_COUNT, window: SET_WINDOW_MS })
    expect(counts.at(-1)).toBe(PATH_COUNT)
  })

  test('the figure leaves touch scrolling to the page', async ({ page }) => {
    await showFigure(page)
    await expect(figure(page)).not.toHaveCSS('touch-action', 'none')
  })

  test('moving the pointer up and down leaves the strike where it is', async ({ page }) => {
    await showFigure(page)
    const strike = page.getByText('Strike', { exact: true }).locator('xpath=following-sibling::dd')
    const rect = await figure(page).boundingBox()
    const atRest = await strike.textContent()
    for (const share of [0.15, 0.85]) {
      await page.mouse.move(rect.x + rect.width * 0.7, rect.y + rect.height * share)
      await page.waitForTimeout(300)
      await expect(strike).toHaveText(atRest)
    }
  })
})
