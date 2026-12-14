import { expect, test } from '@playwright/test'
import { mostLitInFrames, pressHoldRelease } from './grid.js'
import { open } from './site.js'

const BACKDROP = { x: 20, y: 780 }
const WINDOW_EDGE = { x: 60, y: 150 }
const HOLD_FRAMES = 40
const WATCH_FRAMES = 30
const IDLE_FRAMES = 200
const FOOTER_GUTTER = [0, 0, 72, 800]

function windowNamed(page, name) {
  return page.getByRole('dialog', { name })
}

function cvLink(page) {
  return page.getByRole('link', { name: 'CV (PDF)', exact: true })
}

function playButton(page) {
  return page.getByRole('button', { name: 'play push_swap', exact: true })
}

async function openWindow(page, opener, name) {
  await opener.click()
  const dialog = windowNamed(page, name)
  await expect(dialog.locator('[data-window-part="content"]')).toHaveJSProperty('inert', false)
  return dialog
}

function fades(image) {
  return image.locator('xpath=../..').locator(':scope > span[aria-hidden="true"]')
}

function sheetWidth(dialog) {
  return dialog.evaluate((element) => element.clientWidth)
}

async function shownSize(image) {
  const { width, height } = await image.evaluate((element) => ({ width: element.offsetWidth, height: element.offsetHeight }))
  return `cv.pdf${width} × ${height}`
}

function watchDrawnSizes() {
  window.drawnSizes = []
  const fill = CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
    if (/^\d+ × \d+$/.test(text)) window.drawnSizes.push(text)
    return fill.call(this, text, ...rest)
  }
}

async function litAfterHold(page, point) {
  await pressHoldRelease(page, point, HOLD_FRAMES)
  return mostLitInFrames(page, FOOTER_GUTTER, WATCH_FRAMES)
}

test.describe('windows', () => {
  for (const [opener, name] of [
    [playButton, 'push_swap'],
    [cvLink, 'cv.pdf'],
  ]) {
    test(`the page grid does not answer the pointer while the ${name} window is open, and does again once it closes`, async ({ page }) => {
      await open(page, '/')
      const dialog = await openWindow(page, opener(page), name)
      expect(await litAfterHold(page, BACKDROP)).toBe(0)
      expect(await litAfterHold(page, WINDOW_EDGE)).toBe(0)
      await page.mouse.move(BACKDROP.x + 40, BACKDROP.y - 300, { steps: 8 })
      expect(await mostLitInFrames(page, FOOTER_GUTTER, IDLE_FRAMES)).toBe(0)
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      expect(await litAfterHold(page, BACKDROP)).toBeGreaterThan(0)
    })
  }

  test('the push_swap window carries its frame label, closes on Escape and gives focus back', async ({ page }) => {
    await open(page, '/')
    const dialog = await openWindow(page, playButton(page), 'push_swap')
    await expect(dialog).toContainText(/push_swap\s*\d+ × \d+/)
    await expect(dialog.getByRole('button', { name: 'Close' })).toHaveAttribute('aria-keyshortcuts', 'Escape')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(playButton(page)).toBeFocused()
  })

  test('the footer CV link stays a link to the PDF and opens the CV window', async ({ page }) => {
    await open(page, '/')
    const link = cvLink(page)
    await expect(link).toHaveAttribute('href', '/cv.pdf')
    const dialog = await openWindow(page, link, 'cv.pdf')
    await expect(dialog.getByRole('img', { name: /Page one of the CV/ })).toBeVisible()
    await expect(dialog.getByRole('link', { name: /Download PDF/ })).toHaveAttribute('download', '')
    await expect(dialog.getByRole('link', { name: /Download PDF/ })).toHaveAttribute('href', '/cv.pdf')
    await dialog.getByRole('button', { name: 'Actual size' }).click()
    await expect(dialog.getByRole('button', { name: 'Actual size' })).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => dialog.getByRole('img').evaluate((image) => Math.round(image.getBoundingClientRect().width))).toBe(816)
    await dialog.evaluate((element) => element.scrollTo(0, element.scrollHeight))
    await expect(dialog.getByRole('button', { name: 'Fit' })).toBeInViewport()
    await dialog.getByRole('button', { name: 'Fit' }).click()
    await expect(dialog.getByRole('button', { name: 'Fit' })).toHaveAttribute('aria-pressed', 'true')
    await dialog.evaluate((element) => element.scrollTo(0, 0))
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(dialog).toBeHidden()
    await expect(link).toBeFocused()
  })

  test('the hero CV button stays a link to the PDF and opens the CV window from the keyboard and the mouse', async ({ page }) => {
    await open(page, '/')
    const button = page.locator('[data-grid-zone="hero"]').getByRole('link', { name: 'CV', exact: true })
    await expect(button).toHaveAttribute('href', '/cv.pdf')
    await expect(button).toHaveAttribute('download', '')
    const preloaded = page.waitForRequest((request) => /\/cv(-816)?\.avif$/.test(request.url()))
    await button.focus()
    await preloaded
    await page.keyboard.press('Enter')
    const dialog = windowNamed(page, 'cv.pdf')
    await expect(dialog.getByRole('img', { name: /Page one of the CV/ })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(button).toBeFocused()
    expect(await button.evaluate((element) => getComputedStyle(element).clipPath)).not.toBe('none')
    await expect(button.locator('canvas.notch-cells')).toHaveCount(1)
    await openWindow(page, button, 'cv.pdf')
  })

  test('a modified click on the hero CV button is left to the browser', async ({ page }) => {
    await open(page, '/')
    const button = page.locator('[data-grid-zone="hero"]').getByRole('link', { name: 'CV', exact: true })
    const prevented = await button.evaluate((element) => {
      const results = []
      const record = (event) => {
        results.push(event.defaultPrevented)
        event.preventDefault()
      }
      window.addEventListener('click', record)
      for (const key of ['metaKey', 'ctrlKey', 'shiftKey']) element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, [key]: true }))
      window.removeEventListener('click', record)
      return results
    })
    expect(prevented).toEqual([false, false, false])
    await expect(windowNamed(page, 'cv.pdf')).toBeHidden()
  })

  test('at 390 wide the CV opens at Fit with the actions under it, and Actual size shows that the page goes on sideways', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await open(page, '/')
    const dialog = await openWindow(page, cvLink(page), 'cv.pdf')
    const image = dialog.getByRole('img', { name: /Page one of the CV/ })
    await expect(dialog.getByRole('button', { name: 'Fit' })).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => image.evaluate((element) => Math.round(element.getBoundingClientRect().width))).toBe(await sheetWidth(dialog))
    await expect(dialog.getByRole('link', { name: /Download PDF/ })).toBeInViewport()
    await expect(dialog.getByRole('link', { name: /Open in a new tab/ })).toBeInViewport()
    await expect(dialog.getByRole('button', { name: 'Actual size' })).toBeInViewport()
    const gap = await dialog.evaluate((element) => element.querySelector('[data-window-part="aside"]').getBoundingClientRect().top - element.querySelector('img').getBoundingClientRect().bottom)
    expect(Math.abs(gap)).toBeLessThanOrEqual(1)
    await expect(dialog.getByText(/^cv\.pdf/)).toHaveText(await shownSize(image))
    await dialog.getByRole('button', { name: 'Actual size' }).click()
    await expect.poll(() => image.evaluate((element) => Math.round(element.getBoundingClientRect().width))).toBe(816)
    await expect(dialog.getByText(/^cv\.pdf/)).toHaveText('cv.pdf816 × 1056')
    expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
    await expect(fades(image).last()).toHaveCSS('opacity', '1')
    await expect(fades(image).first()).toHaveCSS('opacity', '0')
    await image.evaluate((element) => element.parentElement.scrollTo(element.parentElement.scrollWidth, 0))
    await expect(fades(image).last()).toHaveCSS('opacity', '0')
    await expect(fades(image).first()).toHaveCSS('opacity', '1')
    await dialog.evaluate((element) => element.scrollTo(0, element.scrollHeight))
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport()
  })

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    test(`at ${viewport.width} wide the size drawn with the selection never changes and matches the page shown`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.addInitScript(watchDrawnSizes)
      await open(page, '/')
      await page.evaluate(() => window.drawnSizes.splice(0))
      const dialog = await openWindow(page, cvLink(page), 'cv.pdf')
      const shown = await shownSize(dialog.getByRole('img', { name: /Page one of the CV/ }))
      await expect(dialog.getByText(/^cv\.pdf/)).toHaveText(shown)
      const drawn = await page.evaluate(() => window.drawnSizes)
      expect(drawn.length).toBeGreaterThan(0)
      expect([...new Set(drawn)]).toEqual([shown.replace('cv.pdf', '')])
    })
  }

  test('at Actual size the label and Close stay in view once the page is scrolled', async ({ page }) => {
    await open(page, '/')
    const dialog = await openWindow(page, cvLink(page), 'cv.pdf')
    await dialog.getByRole('button', { name: 'Actual size' }).click()
    await dialog.evaluate((element) => element.scrollTo(0, element.scrollHeight))
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport()
    await expect(dialog.getByText(/^cv\.pdf/)).toBeInViewport()
  })

  test('at Actual size the label and Close sit on a page-coloured strip with a hairline once the page scrolls under them', async ({ page }) => {
    await open(page, '/')
    const dialog = await openWindow(page, cvLink(page), 'cv.pdf')
    const bar = dialog.locator('[data-window-part="label"]')
    await dialog.getByRole('button', { name: 'Actual size' }).click()
    await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await dialog.evaluate((element) => element.scrollTo(0, 400))
    await expect(bar).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await expect(bar).toHaveCSS('border-bottom-color', 'rgb(221, 221, 215)')
    expect(await bar.evaluate((element) => getComputedStyle(element, '::before').backgroundColor)).toBe('rgb(255, 255, 255)')
    await dialog.evaluate((element) => element.scrollTo(0, 0))
    await expect(bar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  })

  test('hover frames hide and page figures hold still while a window is open, and come back once it closes', async ({ page }) => {
    await open(page, '/')
    const link = cvLink(page)
    await link.scrollIntoViewIfNeeded()
    await link.hover()
    await link.click()
    const dialog = windowNamed(page, 'cv.pdf')
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeVisible()
    expect(await page.evaluate(() => [...document.querySelectorAll('.plan-frames')].every((frames) => getComputedStyle(frames).visibility === 'hidden'))).toBe(true)
    const strip = page.locator('[data-grid-figure="push-swap"]')
    const box = await strip.boundingBox()
    const clip = { x: 0, y: box.y, width: 120, height: box.height }
    await page.waitForTimeout(1500)
    const first = await page.screenshot({ clip })
    await page.waitForTimeout(600)
    expect((await page.screenshot({ clip })).equals(first)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    expect(await page.evaluate(() => [...document.querySelectorAll('.plan-frames')].every((frames) => getComputedStyle(frames).visibility === 'visible'))).toBe(true)
  })
})
