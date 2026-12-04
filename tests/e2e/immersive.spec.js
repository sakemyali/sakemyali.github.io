import { expect, test } from '@playwright/test'
import {
  clearAbove,
  framesUntilClear,
  litFootprint,
  litIn,
  litMap,
  litPixels,
  mostLitFor,
  mostLitOverFrames,
  newlyLit,
  overlap,
  pressHoldRelease,
} from './grid.js'
import { expectHeroOffScreen, frames, heading, heroBottom, open } from './site.js'

const VIEWPORT = [0, 0, 1280, 800]
const HOLD_FRAMES = 20
const FOOTPRINT_FRAMES = 40
const MAP_SPACING = 3
const FIELD_MARGIN = 18
const SAME_ZONE_OVERLAP = 0.8
const OTHER_ZONE_OVERLAP = 0.3
const SECTION_PRESS = { x: 200, y: 410 }
const POINTER = { x: 900, y: 420 }
const CONTACT_POINTER = { x: 900, y: 300 }
const SECTION_TOP = 200
const WATCH_FRAMES = 30
const IDLE_MS = 1_500
const IDLE_WAIT_MS = 5_000
const IDLE_WATCH_MS = 3_200
const VANISH_FRAMES = 6
const BAND_ABOVE = 100
const BAND_BELOW = 130
const POINTER_CLEARANCE = 100
const NEAR_POINTER = 100
const POLL_MS = 50
const NEAR_BURST = 60
const THROWS = 3
const LEAVE_LIMIT_MS = 25_000
const GONE_SAMPLES = 30
const RETURN_WATCH_MS = 4_000

function fieldCanvas(page) {
  return page.getByRole('img', { name: /Draw a field by dragging/ })
}

function boxOf(rect, margin = 0) {
  return [rect.x - margin, rect.y - margin, rect.width + 2 * margin, rect.height + 2 * margin]
}

function nearPointer(point) {
  return [point.x - NEAR_POINTER, point.y - NEAR_POINTER, 2 * NEAR_POINTER, 2 * NEAR_POINTER]
}

function rowBandAwayFrom(page, point) {
  const top = point.y - BAND_ABOVE
  const height = BAND_ABOVE + BAND_BELOW
  const left = [0, top, point.x - POINTER_CLEARANCE, height]
  const right = [point.x + POINTER_CLEARANCE, top, VIEWPORT[2], height]
  return async () => (await litPixels(page, left)) + (await litPixels(page, right))
}

function pointTarget(page, point) {
  return page.evaluate(({ x, y }) => {
    const element = document.elementFromPoint(x, y)
    return {
      zone: element?.closest('[data-grid-zone]')?.getAttribute('data-grid-zone') ?? null,
      interactive: Boolean(element?.closest('a, button, input, [data-grid-skip]')),
    }
  }, point)
}

async function bringToTop(page, selector, top) {
  await page.locator(selector).first().evaluate((element, offset) => {
    window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - offset)
  }, top)
  await frames(page, 4)
}

async function restOn(page, selector, zone, point = POINTER) {
  await bringToTop(page, selector, SECTION_TOP)
  await expectHeroOffScreen(page)
  expect(await pointTarget(page, point)).toEqual({ zone, interactive: false })
  expect(await rowBandAwayFrom(page, point)()).toBe(0)
  await page.mouse.move(point.x, point.y)
}

async function releasePattern(context, selector, zone) {
  const page = await context.newPage()
  await open(page, '/')
  await bringToTop(page, `${selector} h2`, SECTION_PRESS.y)
  expect(await pointTarget(page, SECTION_PRESS)).toEqual({ zone, interactive: false })
  const fieldEdge = (await heroBottom(page)) + FIELD_MARGIN
  const before = await litMap(page, MAP_SPACING)
  await page.mouse.click(SECTION_PRESS.x, SECTION_PRESS.y)
  const pattern = newlyLit(before, await litFootprint(page, MAP_SPACING, FOOTPRINT_FRAMES))
  await page.close()
  return clearAbove(pattern, MAP_SPACING, VIEWPORT[2], fieldEdge)
}

function burstBox(point) {
  return [point.x - NEAR_BURST, point.y - NEAR_BURST, 2 * NEAR_BURST, 2 * NEAR_BURST]
}

function trackSample(run, bandLit, burstLit) {
  const bursting = burstLit > 0
  if (bursting && !run.bursting) run.bursts++
  run.bursting = bursting
  run.clearSamples = bandLit === 0 && !bursting ? run.clearSamples + 1 : 0
}

async function watchUntilGone(page, band, burst) {
  const start = Date.now()
  const run = { bursts: 0, bursting: false, clearSamples: 0 }
  while (Date.now() - start < LEAVE_LIMIT_MS && run.clearSamples < GONE_SAMPLES) {
    await frames(page, 1)
    trackSample(run, await band(), await burst())
  }
  return run
}

async function appears(page, band) {
  await expect.poll(band, { timeout: IDLE_WAIT_MS, intervals: [POLL_MS] }).toBeGreaterThan(0)
}

async function wiggle(page, point) {
  await page.mouse.move(point.x - 50, point.y)
  for (let k = 0; k < 6; k++) {
    await page.mouse.move(point.x + 50, point.y, { steps: 8 })
    await page.mouse.move(point.x - 50, point.y, { steps: 8 })
  }
  await page.mouse.move(point.x, point.y, { steps: 4 })
}

test.describe('figures own their gestures', () => {
  test('a drag across the ichack field leaves the background at rest and starts no charge', async ({ page }) => {
    await open(page, '/project/ichack26')
    await fieldCanvas(page).scrollIntoViewIfNeeded()
    const rect = await fieldCanvas(page).boundingBox()
    const viewport = litIn(page, VIEWPORT)
    expect(await viewport()).toBe(0)
    await page.mouse.move(rect.x + 40, rect.y + 40)
    await page.mouse.down()
    expect(await mostLitOverFrames(page, viewport, WATCH_FRAMES)).toBe(0)
    await page.mouse.move(rect.x + rect.width - 40, rect.y + rect.height / 2, { steps: 25 })
    await page.mouse.up()
    expect(await mostLitOverFrames(page, viewport, WATCH_FRAMES)).toBe(0)
  })
})

test.describe('heat runs under text', () => {
  test('a press on a text block lights pixels inside the text box', async ({ page }) => {
    await open(page, '/no-such-page')
    const rect = await heading(page).boundingBox()
    const text = litIn(page, boxOf(rect))
    expect(await text()).toBe(0)
    await pressHoldRelease(page, { x: rect.x + 30, y: rect.y + rect.height / 2 }, HOLD_FRAMES)
    await expect.poll(text).toBeGreaterThan(0.3 * rect.width * rect.height)
  })
})

test.describe('a release propagates by section', () => {
  test('releases in work and experience light different patterns a moment later', async ({ context }) => {
    const work = await releasePattern(context, '#work', 'work')
    const workAgain = await releasePattern(context, '#work', 'work')
    const experience = await releasePattern(context, '#experience', 'experience')
    expect(work.some(Boolean)).toBe(true)
    expect(experience.some(Boolean)).toBe(true)
    expect(overlap(work, workAgain)).toBeGreaterThan(SAME_ZONE_OVERLAP)
    expect(overlap(work, experience)).toBeLessThan(OTHER_ZONE_OVERLAP)
  })
})

test.describe('resting pointer', () => {
  test('the pointer stops heating once it stops moving', async ({ page }) => {
    await open(page, '/')
    await bringToTop(page, '#contact', SECTION_TOP)
    await expectHeroOffScreen(page)
    expect(await pointTarget(page, CONTACT_POINTER)).toEqual({ zone: 'contact', interactive: false })
    const near = litIn(page, nearPointer(CONTACT_POINTER))
    await wiggle(page, CONTACT_POINTER)
    await expect.poll(near).toBeGreaterThan(0)
    await expect.poll(near, { timeout: 3_000 }).toBe(0)
    expect(await mostLitOverFrames(page, near, WATCH_FRAMES)).toBe(0)
  })
})

test.describe('idle character', () => {
  test('appears in the pointer row after 1.5 s of stillness and vanishes on a move', async ({ page }) => {
    await open(page, '/')
    await restOn(page, '#experience', 'experience')
    const stillSince = Date.now()
    const band = rowBandAwayFrom(page, POINTER)
    expect(await band()).toBe(0)
    await expect.poll(band, { timeout: IDLE_WAIT_MS, intervals: [POLL_MS] }).toBeGreaterThan(0)
    expect(Date.now() - stillSince).toBeGreaterThanOrEqual(IDLE_MS - 100)
    await page.mouse.move(POINTER.x + 1, POINTER.y)
    expect(await framesUntilClear(page, band, VANISH_FRAMES)).toBeGreaterThan(0)
  })

  test('after three throws it leaves and returns only once the pointer moves', async ({ page }) => {
    test.setTimeout(60_000)
    await open(page, '/')
    await restOn(page, '#experience', 'experience')
    const band = rowBandAwayFrom(page, POINTER)
    await appears(page, band)
    const run = await watchUntilGone(page, band, litIn(page, burstBox(POINTER)))
    expect(run.clearSamples).toBe(GONE_SAMPLES)
    expect(run.bursts).toBe(THROWS)
    expect(await mostLitFor(page, band, RETURN_WATCH_MS)).toBe(0)
    await page.mouse.move(POINTER.x + 1, POINTER.y)
    await appears(page, band)
  })

  test('never appears in the contact section', async ({ page }) => {
    await open(page, '/')
    await restOn(page, '#contact', 'contact', CONTACT_POINTER)
    expect(await mostLitFor(page, rowBandAwayFrom(page, CONTACT_POINTER), IDLE_WATCH_MS)).toBe(0)
  })
})

test.describe('immersive grid with reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(heading(page)).toBeVisible()
  })

  test('the idle character never appears', async ({ page }) => {
    await restOn(page, '#experience', 'experience')
    expect(await mostLitFor(page, rowBandAwayFrom(page, POINTER), IDLE_WATCH_MS)).toBe(0)
  })

  test('a press on text lights nothing', async ({ page }) => {
    await bringToTop(page, '#experience h2', SECTION_PRESS.y)
    await expectHeroOffScreen(page)
    const viewport = litIn(page, VIEWPORT)
    const resting = await mostLitOverFrames(page, viewport, WATCH_FRAMES)
    await pressHoldRelease(page, SECTION_PRESS, HOLD_FRAMES)
    expect(await mostLitOverFrames(page, viewport, WATCH_FRAMES)).toBe(resting)
  })
})
