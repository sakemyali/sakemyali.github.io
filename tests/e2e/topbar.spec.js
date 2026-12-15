import { expect, test } from '@playwright/test'
import { frames, navLink, open } from './site.js'

function bar(page) {
  return page.locator('[data-topbar]')
}

function barTop(page) {
  return bar(page).evaluate((element) => Math.round(element.getBoundingClientRect().top))
}

async function scrollTo(page, y) {
  await page.evaluate((target) => window.scrollTo(0, target), y)
  await frames(page, 2)
}

async function expectShownAtTop(page) {
  await expect(bar(page)).toHaveAttribute('data-reveal', 'shown')
  await expect.poll(() => barTop(page)).toBe(0)
}

function offCentre(page, selector) {
  return page.evaluate((within) => {
    const boxes = [...document.querySelectorAll(within)].map((element) => element.getBoundingClientRect())
    const left = Math.min(...boxes.map((box) => box.left))
    const right = Math.max(...boxes.map((box) => box.right))
    return Math.abs((left + right) / 2 - document.documentElement.clientWidth / 2)
  }, selector)
}

async function expectOutOfView(page) {
  await expect.poll(async () => (await bar(page).boundingBox()).y + (await bar(page).boundingBox()).height).toBeLessThanOrEqual(0)
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test.describe(`top bar at ${viewport.width}px`, () => {
    test.use({ viewport })

    test('hides on the way down, comes back fixed at the top on a short scroll up, and returns to its place at the top', async ({ page }) => {
      await open(page, '/')
      await expect(bar(page)).not.toHaveAttribute('data-reveal')
      const height = await bar(page).evaluate((element) => element.offsetHeight)
      const contentTop = await page.locator('#content').evaluate((element) => element.offsetTop)
      await scrollTo(page, 600)
      await scrollTo(page, 1200)
      await expectOutOfView(page)
      await scrollTo(page, 1194)
      await expect(bar(page)).not.toHaveAttribute('data-reveal', 'shown')
      await scrollTo(page, 1180)
      await expectShownAtTop(page)
      await expect(bar(page)).toBeInViewport()
      await expect(bar(page)).toHaveCSS('position', 'sticky')
      expect(await page.locator('#content').evaluate((element) => element.offsetTop)).toBe(contentTop)
      expect(await bar(page).evaluate((element) => element.offsetHeight)).toBe(height)
      await scrollTo(page, 1400)
      await expect(bar(page)).toHaveAttribute('data-reveal', 'hidden')
      await expectOutOfView(page)
      await scrollTo(page, 1300)
      await expectShownAtTop(page)
      await scrollTo(page, 0)
      await expect(bar(page)).not.toHaveAttribute('data-reveal')
      await expect(bar(page)).toHaveCSS('position', 'static')
      await expect.poll(() => barTop(page)).toBe(0)
    })

    test('the menu sits centred at rest and on the shown strip, and so does the footer end line', async ({ page }) => {
      await open(page, '/')
      expect(await offCentre(page, '[data-topbar] nav a')).toBeLessThanOrEqual(1)
      await scrollTo(page, 1200)
      await scrollTo(page, 1100)
      await expectShownAtTop(page)
      expect(await offCentre(page, '[data-topbar] nav a')).toBeLessThanOrEqual(1)
      await page.locator('[data-part="End line"]').scrollIntoViewIfNeeded()
      expect(await offCentre(page, '[data-part="End line"] a, [data-part="End line"] button')).toBeLessThanOrEqual(1)
    })
  })
}

test('the strip behind the shown bar is the page colour with a hairline in the line colour', async ({ page }) => {
  await open(page, '/')
  await scrollTo(page, 1200)
  await scrollTo(page, 1100)
  await expectShownAtTop(page)
  await expect(bar(page)).toHaveCSS('border-image-source', 'linear-gradient(to top, rgb(221, 221, 215) 1px, rgb(255, 255, 255) 1px)')
})

test('keyboard focus on a menu link brings the bar back while it is out of view', async ({ page }) => {
  await open(page, '/')
  await scrollTo(page, 600)
  await scrollTo(page, 1200)
  await expectOutOfView(page)
  const before = await page.evaluate(() => window.scrollY)
  await navLink(page, 'Work').focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(navLink(page, 'Work')).toBeFocused()
  await expect(navLink(page, 'Work')).toBeInViewport()
  await expect.poll(() => barTop(page)).toBe(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
})

test('an anchor jump up the page lands below the shown bar', async ({ page }) => {
  await open(page, '/')
  await page.locator('#contact').scrollIntoViewIfNeeded()
  await frames(page, 2)
  await navLink(page, 'Experience').click()
  await expect(page).toHaveURL('/#experience')
  await expect.poll(() => page.locator('#experience').evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(96)
  await expectShownAtTop(page)
  const barBottom = await bar(page).evaluate((element) => element.getBoundingClientRect().bottom)
  expect(barBottom).toBeLessThan(96)
})

test('with reduced motion the bar appears and disappears without a slide', async ({ page }) => {
  await open(page, '/')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await scrollTo(page, 600)
  await scrollTo(page, 1200)
  await scrollTo(page, 1100)
  await expect(bar(page)).toHaveAttribute('data-reveal', 'shown')
  await expect(bar(page)).toHaveCSS('transition-duration', '0s')
  expect(await barTop(page)).toBe(0)
  await scrollTo(page, 1300)
  await expect(bar(page)).toHaveAttribute('data-reveal', 'hidden')
  const box = await bar(page).boundingBox()
  expect(box.y + box.height).toBeLessThanOrEqual(0)
})
