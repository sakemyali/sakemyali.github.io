import { expect, test } from '@playwright/test'
import { ROUTES, frames, heading, loaderCover, settled } from './site.js'

const NATURAL_END_MS = 12_000
const SKIP_MS = 1_000
const HOME = ROUTES[0]

function marks(page) {
  return page.locator('canvas.loader-marks')
}

async function runStarted(page) {
  await loaderCover(page).waitFor({ state: 'attached' })
  await page.locator('.tool-strip[data-open]').waitFor({ state: 'attached' })
}

async function skipsWithin(page, act) {
  await expect(async () => {
    await act()
    await expect(loaderCover(page)).toHaveCount(0, { timeout: SKIP_MS })
  }).toPass({ timeout: 3_000 })
}

async function recordLoaderMounts(page) {
  await page.addInitScript(() => {
    window.loaderMounted = false
    const seen = () => {
      if (document.querySelector('.loader-cover, .loader-marks')) {
        window.loaderMounted = true
      }
    }
    new MutationObserver(seen).observe(document, {
      childList: true,
      subtree: true,
    })
  })
}

test.describe('first-load loader', () => {
  test('finishes by itself and leaves the page fully visible', async ({ page }) => {
    await page.goto('/')
    await runStarted(page)
    await expect(loaderCover(page)).toHaveCount(0, { timeout: NATURAL_END_MS })
    await expect(marks(page)).toHaveCount(0)
    await settled(page)
    await expect(heading(page)).toContainText(HOME.heading)
    await expect(heading(page)).toBeInViewport()
  })

  test('a click skips it', async ({ page }) => {
    await page.goto('/')
    await runStarted(page)
    await skipsWithin(page, () => page.mouse.click(4, 796))
    await settled(page)
  })

  test('a key press skips it', async ({ page }) => {
    await page.goto('/')
    await runStarted(page)
    await skipsWithin(page, () => page.keyboard.press('Shift'))
    await settled(page)
  })

  test('scrolling during it does not skip it', async ({ page }) => {
    await page.goto('/')
    await runStarted(page)
    await page.mouse.move(640, 400)
    await page.mouse.wheel(0, 600)
    await page.mouse.wheel(0, 600)
    await frames(page, 6)
    await expect(loaderCover(page)).toHaveCount(1)
    await expect(marks(page)).not.toHaveCSS('opacity', '0')
    await expect(loaderCover(page)).toHaveCount(0, { timeout: NATURAL_END_MS })
  })
})

test.describe('with reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await recordLoaderMounts(page)
  })

  test('the page is visible at once and the loader never mounts', async ({ page }) => {
    await page.goto('/')
    await expect(heading(page)).toBeVisible({ timeout: 3_000 })
    await expect(page.locator('[data-build="wait"]')).toHaveCount(0)
    await expect(page.locator('.page-body')).toHaveCSS('opacity', '1')
    await page.locator('#work a[href^="/project/"]').first().click()
    await expect(page).toHaveURL(/\/project\//)
    await expect(heading(page)).toBeVisible()
    expect(await page.evaluate(() => window.loaderMounted)).toBe(false)
  })
})
