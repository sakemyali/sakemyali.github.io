import { expect, test } from '@playwright/test'
import { ROUTES, frames, heading, loaderCover, navLink, open, runStarted, settled } from './site.js'

const NATURAL_END_MS = 12_000
const SKIP_MS = 1_000
const HOME = ROUTES[0]

function marks(page) {
  return page.locator('canvas.loader-marks')
}

async function skippedWithin(page) {
  await expect(loaderCover(page)).toHaveCount(0, { timeout: SKIP_MS })
  await expect(marks(page)).toHaveCount(0)
  await settled(page)
}

async function recordLoaderMounts(page) {
  await page.addInitScript(() => {
    window.loaderMounted = false
    const seen = () => {
      if (document.querySelector('.loader-cover, .loader-marks')) window.loaderMounted = true
    }
    new MutationObserver(seen).observe(document, { childList: true, subtree: true })
  })
}

async function recordRouteRun(page) {
  await page.evaluate(() => {
    window.routeRun = { marks: false, fill: false }
    const seen = () => {
      if (document.querySelector('canvas.loader-marks')) window.routeRun.marks = true
      if (document.querySelector('[data-build="fill-quick"]')) window.routeRun.fill = true
    }
    new MutationObserver(seen).observe(document, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-build'],
    })
  })
}

function routeRunSeen(page) {
  return page.evaluate(() => window.routeRun)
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

  test('one click skips it', async ({ page }) => {
    await page.goto('/')
    await runStarted(page)
    await page.mouse.click(4, 796)
    await skippedWithin(page)
  })

  test('one key press skips it', async ({ page }) => {
    await page.goto('/')
    await runStarted(page)
    await page.keyboard.press('Shift')
    await skippedWithin(page)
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

test.describe('route loader', () => {
  test('a client navigation draws the route loader, then the page settles', async ({ page }) => {
    await open(page, '/')
    await recordRouteRun(page)
    await navLink(page, 'Writing').click()
    await expect(page).toHaveURL('/writing')
    await expect(heading(page)).toContainText('Writing')
    await expect.poll(() => routeRunSeen(page)).toEqual({ marks: true, fill: true })
    await expect(marks(page)).toHaveCount(0)
    await settled(page)
  })
})

test.describe('with reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await recordLoaderMounts(page)
  })

  test('the page is visible at once and no loader ever mounts', async ({ page }) => {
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
