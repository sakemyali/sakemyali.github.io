import { expect, test } from '@playwright/test'
import { ROUTES, open } from './site.js'

const SPENT_PATHS = 10
const RESTART_MS = 1_000
const LAUNCH_LIMIT = 42
const LIMIT_STEP = 10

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

function fractalPicture(page) {
  return page.getByRole('img', { name: /drawn by escape time at \d+ iterations/ })
}

function zoomFactor(page) {
  return page.getByRole('status', { name: 'Zoom' })
}

function iterationLimit(page) {
  return page.getByRole('status', { name: 'Iteration limit' })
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

  test('a fractal set preset draws that set from the launch view', async ({ page }) => {
    await open(page, '/project/fract-ol')
    await fractalPicture(page).scrollIntoViewIfNeeded()
    await fractalPicture(page).click()
    await expect(fractalPicture(page)).toHaveAccessibleName(new RegExp(`at ${LAUNCH_LIMIT + LIMIT_STEP} iterations`))
    await expect(zoomFactor(page)).toHaveText('1.42x')
    await expect(iterationLimit(page)).toHaveText(String(LAUNCH_LIMIT + LIMIT_STEP))
    await choose(page, 'Set: Burning Ship')
    await expect(fractalPicture(page)).toHaveAccessibleName(new RegExp(`^Burning Ship drawn by escape time at ${LAUNCH_LIMIT} iterations`))
    await expect(zoomFactor(page)).toHaveText('1.00x')
    await expect(iterationLimit(page)).toHaveText(String(LAUNCH_LIMIT))
  })
})
