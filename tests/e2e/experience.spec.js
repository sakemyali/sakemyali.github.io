import { expect, test } from '@playwright/test'
import { experience } from '../../src/data/index.js'
import { litPixels, pixelSignature } from './grid.js'
import { frames, heading, open, settled } from './site.js'

const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const EASE_FRAMES = 90
const STEADY_FRAMES = 10
const STEADY_TRIES = 30
const LAYOUT_FRAMES = 40
const AWAY = { x: 1220, y: 40 }
const CENTRE_HALF = 54
const HEAT_COOL_FRAMES = 30
const SAMPLE_FRAMES = 20
const PARTED_SHARE = 0.4

function figureBox(page) {
  return page.locator('[data-grid-figure="experience"]')
}

function monthTicks(page) {
  return figureBox(page).locator('xpath=following-sibling::div[1]').locator('span')
}

function roleRow(page, index) {
  return page.locator('#experience li').nth(index)
}

async function canvasBox(page) {
  const rect = await figureBox(page).boundingBox()
  return [rect.x, rect.y, rect.width, rect.height]
}

async function untilSteady(page, read, what, gap = STEADY_FRAMES) {
  let previous = JSON.stringify(await read())
  for (let k = 0; k < STEADY_TRIES; k++) {
    await frames(page, gap)
    const current = JSON.stringify(await read())
    if (current === previous) return JSON.parse(current)
    previous = current
  }
  throw new Error(`${what} never held still`)
}

async function showFigure(page) {
  await figureBox(page).evaluate((element) => element.scrollIntoView({ block: 'center' }))
  return untilSteady(page, () => canvasBox(page), 'the figure box')
}

async function rowInView(page, index) {
  await roleRow(page, index).evaluate((element) => element.scrollIntoView({ block: 'center' }))
  await frames(page, 4)
}

function layoutSettled(page) {
  return untilSteady(page, () => page.evaluate(() => document.body.scrollHeight), 'the page height', LAYOUT_FRAMES)
}

function steadySignature(page, box) {
  return untilSteady(page, () => pixelSignature(page, box), 'the figure')
}

function focusInPlace(page, index) {
  return roleRow(page, index).evaluate((element) => element.focus({ preventScroll: true }))
}

function blurInPlace(page, index) {
  return roleRow(page, index).evaluate((element) => element.blur())
}

function centreOf(box) {
  return { x: box[0] + box[2] / 2, y: box[1] + box[3] / 2 }
}

function squareAround(point) {
  return [point.x - CENTRE_HALF, point.y - CENTRE_HALF, 2 * CENTRE_HALF, 2 * CENTRE_HALF]
}

async function litOverFrames(page, box, count) {
  let total = 0
  for (let k = 0; k < count; k++) {
    await frames(page, 1)
    total += await litPixels(page, box)
  }
  return total
}

async function moveAway(page) {
  await page.mouse.move(AWAY.x, AWAY.y)
}

test.describe('Experience figure', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, '/')
  })

  test('the figure box has twelve month ticks', async ({ page }) => {
    await expect(figureBox(page)).toHaveCount(1)
    await expect(figureBox(page)).toHaveAttribute('aria-hidden', 'true')
    await expect(monthTicks(page)).toHaveText(MONTH_INITIALS)
  })

  test('hovering a role row puts it in focus and leaving clears it', async ({ page }) => {
    await rowInView(page, 1)
    await expect(figureBox(page)).not.toHaveAttribute('data-grid-focus')
    await roleRow(page, 1).hover()
    await expect(figureBox(page)).toHaveAttribute('data-grid-focus', '1')
    await moveAway(page)
    await expect(figureBox(page)).not.toHaveAttribute('data-grid-focus')
  })

  test('a mouse click on a role row does not keep it in focus once the mouse leaves', async ({ page }) => {
    await rowInView(page, 2)
    await roleRow(page, 2).click()
    await expect(roleRow(page, 2)).toBeFocused()
    await expect(figureBox(page)).toHaveAttribute('data-grid-focus', '2')
    await moveAway(page)
    await expect(roleRow(page, 2)).toBeFocused()
    await expect(figureBox(page)).not.toHaveAttribute('data-grid-focus')
  })

  test('keyboard focus holds while the mouse passes over another row', async ({ page }) => {
    await rowInView(page, 1)
    await roleRow(page, 0).focus()
    await page.keyboard.press('Tab')
    await expect(roleRow(page, 1)).toBeFocused()
    await roleRow(page, 3).hover()
    await expect(figureBox(page)).toHaveAttribute('data-grid-focus', '3')
    await moveAway(page)
    await expect(figureBox(page)).toHaveAttribute('data-grid-focus', '1')
  })

  test('keyboard focus on a role row puts it in focus and moving on clears it', async ({ page }) => {
    const last = experience.length - 1
    await roleRow(page, last - 1).focus()
    await expect(figureBox(page)).toHaveAttribute('data-grid-focus', String(last - 1))
    await page.keyboard.press('Tab')
    await expect(roleRow(page, last)).toBeFocused()
    await expect(figureBox(page)).toHaveAttribute('data-grid-focus', String(last))
    await page.keyboard.press('Tab')
    await expect(figureBox(page)).not.toHaveAttribute('data-grid-focus')
  })

  test('the pointer resting over the centre parts the cells there', async ({ page }) => {
    await moveAway(page)
    const box = await showFigure(page)
    const centre = centreOf(box)
    const square = squareAround(centre)
    const away = await litOverFrames(page, square, SAMPLE_FRAMES)
    await page.mouse.move(centre.x, centre.y)
    await frames(page, HEAT_COOL_FRAMES)
    const resting = await litOverFrames(page, square, SAMPLE_FRAMES)
    expect(away).toBeGreaterThan(0)
    expect(resting).toBeLessThan(away * PARTED_SHARE)
  })

  test('the figure lights cells inside its box', async ({ page }) => {
    const box = await showFigure(page)
    await expect.poll(() => litPixels(page, box)).toBeGreaterThan(0)
  })
})

test.describe('Experience figure with reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await settled(page)
    await expect(heading(page)).toBeVisible()
    await layoutSettled(page)
    await moveAway(page)
  })

  test('lit pixels inside the box change between no focus and focus', async ({ page }) => {
    const box = await showFigure(page)
    await expect.poll(() => litPixels(page, box)).toBeGreaterThan(0)
    const resting = await steadySignature(page, box)
    await frames(page, EASE_FRAMES)
    expect(await pixelSignature(page, box)).toBe(resting)
    await focusInPlace(page, 0)
    await expect(figureBox(page)).toHaveAttribute('data-grid-focus', '0')
    await expect.poll(() => pixelSignature(page, box)).not.toBe(resting)
    await blurInPlace(page, 0)
    await expect(figureBox(page)).not.toHaveAttribute('data-grid-focus')
    await expect.poll(() => pixelSignature(page, box)).toBe(resting)
    expect(await canvasBox(page)).toEqual(box)
  })
})
