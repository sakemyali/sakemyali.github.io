import { expect, test } from '@playwright/test'
import { litIn, litPixels, mostLitOverFrames } from './grid.js'
import { frames, heading, open } from './site.js'

const WATCH_FRAMES = 30
const RIGHT_SIDE = 0.6
const VIEWPORT_WIDTH = 1280

function boxOf(rect) {
  return [rect.x, rect.y, rect.width, rect.height]
}

function besideOnItsRows(rect) {
  return [rect.x + rect.width, rect.y, VIEWPORT_WIDTH - rect.x - rect.width, rect.height]
}

async function heroRightSide(page) {
  const rect = await page.locator('[data-grid-zone="hero"]').boundingBox()
  const left = rect.x + rect.width * RIGHT_SIDE
  return [left, rect.y, rect.x + rect.width - left, rect.height]
}

test.describe('home grid', () => {
  test('the hero has lit pixels at rest on its right side and beside the headline, none inside it', async ({ page }) => {
    await open(page, '/')
    const right = await heroRightSide(page)
    await expect.poll(() => litPixels(page, right)).toBeGreaterThan(0)
    const rect = await heading(page).boundingBox()
    await expect.poll(() => litPixels(page, besideOnItsRows(rect))).toBeGreaterThan(0)
    expect(await mostLitOverFrames(page, litIn(page, boxOf(rect)), WATCH_FRAMES)).toBe(0)
  })

  test('the Writing section links to /writing', async ({ page }) => {
    await open(page, '/')
    const link = page.locator('[data-grid-zone="writing"]').getByRole('link', { name: 'Read the writing' })
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', '/writing')
    await link.click()
    await expect(page).toHaveURL('/writing')
  })

  test('the push-swap box exists and shows lit pixels', async ({ page }) => {
    await open(page, '/')
    const box = page.locator('[data-grid-figure="push-swap"]')
    await expect(box).toHaveCount(1)
    await box.scrollIntoViewIfNeeded()
    await frames(page, 4)
    await expect.poll(async () => litPixels(page, boxOf(await box.boundingBox()))).toBeGreaterThan(0)
  })
})
