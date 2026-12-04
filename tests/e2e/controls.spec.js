import { expect, test } from '@playwright/test'
import { ROUTES, open } from './site.js'

const SPENT_PATHS = 10
const RESTART_MS = 1_000
const STARTING_RAINFALL = 180
const DRY_RAINFALL = 60

function monteCarloLabel(page) {
  return page.getByText(/^Monte Carlo, \d+ of \d+ paths$/)
}

async function finishedPaths(page) {
  const text = await monteCarloLabel(page).textContent()
  return parseInt(text.replace('Monte Carlo, ', ''), 10)
}

function readoutValue(page, term) {
  return page.locator('dl div').filter({ has: page.locator('dt', { hasText: term }) }).locator('dd')
}

function erosionEstimate(page) {
  return page.locator('output[aria-live="polite"]')
}

async function choose(page, name) {
  const button = page.getByRole('button', { name })
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(button).toHaveAttribute('aria-pressed', 'true')
}

test.describe('no sliders', () => {
  for (const route of ROUTES) {
    test(`${route.path} has no slider or range input`, async ({ page }) => {
      await open(page, route.path)
      await expect(page.getByRole('slider')).toHaveCount(0)
      await expect(page.locator('input[type="range"]')).toHaveCount(0)
    })
  }
})

test.describe('presets', () => {
  test('a volatility preset restarts the Monte Carlo set and changes its readout', async ({ page }) => {
    await open(page, '/project/options-pricing')
    await monteCarloLabel(page).scrollIntoViewIfNeeded()
    await expect.poll(() => finishedPaths(page)).toBeGreaterThanOrEqual(SPENT_PATHS)
    const blackScholes = await readoutValue(page, 'Black–Scholes').textContent()
    await choose(page, 'Volatility: 0.50')
    await expect.poll(() => finishedPaths(page), { timeout: RESTART_MS }).toBeLessThan(SPENT_PATHS)
    await expect(readoutValue(page, 'Black–Scholes')).not.toHaveText(blackScholes)
    await expect.poll(() => finishedPaths(page)).toBeGreaterThan(0)
  })

  test('a terrain preset changes the erosion estimate in proportion', async ({ page }) => {
    await open(page, '/project/ichack26')
    await erosionEstimate(page).scrollIntoViewIfNeeded()
    const before = parseFloat(await erosionEstimate(page).textContent())
    expect(before).toBeGreaterThan(0)
    await choose(page, 'Rainfall: Dry')
    await expect.poll(async () => parseFloat(await erosionEstimate(page).textContent())).toBeCloseTo((before * DRY_RAINFALL) / STARTING_RAINFALL, 1)
  })
})
