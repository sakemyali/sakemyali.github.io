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
import { chessNow } from './chess.js'
import { idleFrames, idleNow, poseBody, throwsIn } from './idle.js'
import { expectHeroOffScreen, frames, heading, heroBottom, open } from './site.js'

const VIEWPORT = [0, 0, 1280, 800]
const HOLD_FRAMES = 20
const TEXT_HOLD_FRAMES = 60
const FOOTPRINT_FRAMES = 40
const MAP_SPACING = 3
const FIELD_MARGIN = 18
const SAME_ZONE_OVERLAP = 0.8
const OTHER_ZONE_OVERLAP = 0.3
const SECTION_PRESS = { x: 320, y: 410 }
const POINTER = { x: 900, y: 420 }
const CONTACT_POINTER = { x: 900, y: 300 }
const SECTION_TOP = 200
const WATCH_FRAMES = 30
const IDLE_MS = 4_000
const IDLE_WAIT_MS = IDLE_MS + 2_000
const IDLE_WATCH_MS = IDLE_WAIT_MS
const ENTRANCE_RADIUS = 460
const MIN_WALK_PIXELS = 60
const VANISH_FRAMES = 20
const BAND_ABOVE = 100
const BAND_BELOW = 130
const POINTER_CLEARANCE = 100
const NEAR_POINTER = 100
const POLL_MS = 50
const THROWS = 3
const LEAVE_LIMIT_MS = 25_000
const GONE_FRAMES = 30
const RETURN_WATCH_MS = IDLE_WAIT_MS
const HELD_WATCH_MS = IDLE_MS + 6_000
const THROW_SHAPE = { coreMin: 8, joinFrames: 12 }
const EXPLOSION_GROWTH = 500
const AFTER_HIT_FRAMES = 90
const NARROW_VIEWPORT = { width: 390, height: 844 }
const NARROW_POINTER = { x: 195, y: 420 }
const NARROW_WATCH_MS = IDLE_MS + 4_000
const WINDUP_WAIT_MS = 10_000
const SWITCH_LIMIT_MS = 5_000
const AFTER_SWITCH_FRAMES = 30
const LEAD_FRAMES = 1
const SWITCH_ATTEMPTS = 3
const CLEAR_WITHIN_FRAMES = 2

function sceneCanvas(page) {
  return page.getByRole('img', { name: /Drag, or use the arrow keys, to move the light/ })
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
  const section = await page.locator(selector).boundingBox()
  const before = await litMap(page, MAP_SPACING)
  await page.mouse.click(SECTION_PRESS.x, SECTION_PRESS.y)
  const pattern = newlyLit(before, await litFootprint(page, MAP_SPACING, FOOTPRINT_FRAMES))
  await page.close()
  return insideRows(clearAbove(pattern, MAP_SPACING, VIEWPORT[2], Math.max(fieldEdge, section.y)), section.y + section.height)
}

function insideRows(map, bottom) {
  const perRow = Math.ceil(VIEWPORT[2] / MAP_SPACING)
  return map.map((lit, index) => (Math.floor(index / perRow) * MAP_SPACING >= bottom ? 0 : lit))
}

function most(frames, key) {
  return Math.max(0, ...frames.map((counts) => counts[key]))
}

function shownCount(page, point) {
  return async () => {
    const counts = await idleNow(page, point)
    return counts.body + counts.blue
  }
}

async function chessAppears(page) {
  await expect.poll(async () => (await chessNow(page)).board, { timeout: IDLE_WAIT_MS, intervals: [POLL_MS] }).toBeGreaterThan(0)
}

function runUntilGone(page, point) {
  return idleFrames(page, point, { limit: LEAVE_LIMIT_MS, quietFrames: GONE_FRAMES })
}

function explosionAfter(frames, start) {
  const before = frames[start].fireAway
  const window = frames.slice(start, start + AFTER_HIT_FRAMES)
  const hit = window.findIndex((counts) => counts.fireAway >= before + EXPLOSION_GROWTH)
  return hit < 0 ? -1 : start + hit
}

function windupFrames(frames) {
  const firstThrow = frames.findIndex((counts) => counts.core >= THROW_SHAPE.coreMin)
  const before = firstThrow < 0 ? frames : frames.slice(0, firstThrow)
  return before.filter((counts) => counts.body > 0 && counts.blue > 0)
}

async function comeBack(page, attempt) {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.mouse.move(POINTER.x + attempt, POINTER.y)
}

async function switchWhileShown(page) {
  expect((await idleFrames(page, POINTER, { limit: WINDUP_WAIT_MS, untilWindup: true })).timedOut).toBe(false)
  const recording = idleFrames(page, POINTER, { limit: SWITCH_LIMIT_MS, afterReduced: AFTER_SWITCH_FRAMES })
  await frames(page, LEAD_FRAMES)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const { frames: seen, timedOut } = await recording
  expect(timedOut).toBe(false)
  const switched = seen.findIndex((counts) => counts.reduced)
  expect(switched).toBeGreaterThan(0)
  const whole = seen[switched - 1].body
  expect(whole).toBeGreaterThan(0)
  const after = seen.slice(switched)
  const cleared = after.findIndex((counts) => !isShown(counts))
  expect(cleared).toBeGreaterThanOrEqual(0)
  expect(cleared).toBeLessThanOrEqual(CLEAR_WITHIN_FRAMES)
  expect(after.slice(0, cleared).every((counts) => counts.body >= whole)).toBe(true)
  expect(after.slice(cleared).some(isShown)).toBe(false)
  return whole === poseBody('windup')
}

function isShown(counts) {
  return counts.body + counts.blue > 0
}

function expectEntrance(recorded, movedAt) {
  expect(recorded[0].at - movedAt).toBeLessThan(IDLE_MS)
  const first = recorded.find(isShown)
  expect(first).toBeDefined()
  expect(first.at - movedAt).toBeGreaterThanOrEqual(IDLE_MS)
  expect(first.bodyLeft).toBeGreaterThanOrEqual(POINTER.x - ENTRANCE_RADIUS)
  expect(first.bodyRight).toBeLessThan(POINTER.x)
  const guardSize = poseBody('guard')
  expect(first.body).toBeLessThan(guardSize)
  const guard = recorded.findIndex((frame) => frame.body === guardSize)
  expect(guard).toBeGreaterThan(recorded.indexOf(first))
  const walking = recorded.slice(guard + 1, -1)
  expect(walking.some((frame) => frame.bodyLeft >= recorded[guard].bodyLeft + MIN_WALK_PIXELS)).toBe(true)
  expect(recorded[guard].bodyTop).toBeLessThanOrEqual(POINTER.y)
  expect(recorded[guard].bodyBottom).toBeGreaterThanOrEqual(POINTER.y)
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
  test('a drag across the miniRT scene leaves the background at rest and starts no charge', async ({ page }) => {
    await open(page, '/project/minirt')
    await sceneCanvas(page).scrollIntoViewIfNeeded()
    const rect = await sceneCanvas(page).boundingBox()
    const viewport = litIn(page, VIEWPORT)
    expect(await viewport()).toBe(0)
    const scene = () => sceneCanvas(page).evaluate((canvas) => canvas.toDataURL())
    const before = await scene()
    await page.mouse.move(rect.x + 40, rect.y + 40)
    await page.mouse.down()
    await expect.poll(scene).not.toBe(before)
    const pressed = await scene()
    expect(await mostLitOverFrames(page, viewport, WATCH_FRAMES)).toBe(0)
    await page.mouse.move(rect.x + rect.width - 40, rect.y + rect.height / 2, { steps: 25 })
    await expect.poll(scene).not.toBe(pressed)
    await page.mouse.up()
    expect(await mostLitOverFrames(page, viewport, WATCH_FRAMES)).toBe(0)
  })
})

test.describe('heat runs under text', () => {
  test('a press beside a text block lights pixels inside the text box', async ({ page }) => {
    await open(page, '/no-such-page')
    const rect = await heading(page).boundingBox()
    const text = litIn(page, boxOf(rect))
    expect(await text()).toBe(0)
    await pressHoldRelease(page, { x: rect.x + rect.width + 30, y: rect.y + rect.height / 2 }, TEXT_HOLD_FRAMES)
    await expect.poll(text).toBeGreaterThan(0.3 * rect.width * rect.height)
  })
})

test.describe('a release propagates by section', () => {
  test('releases in work and experience light different patterns inside their own sections a moment later', async ({ context }) => {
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
  test('gathers near the pointer after 4 s, walks towards it and vanishes on a move', async ({ page }) => {
    await open(page, '/')
    const movement = page.evaluate((point) => new Promise((done) => {
      function onMove(event) {
        if (event.clientX !== point.x || event.clientY !== point.y) return
        window.removeEventListener('pointermove', onMove)
        done(event.timeStamp)
      }
      window.addEventListener('pointermove', onMove)
    }), POINTER)
    await restOn(page, '#experience', 'experience')
    const movedAt = await movement
    const entrance = await idleFrames(page, POINTER, { limit: WINDUP_WAIT_MS, untilWindup: true })
    expect(entrance.timedOut).toBe(false)
    expectEntrance(entrance.frames, movedAt)
    await page.mouse.move(POINTER.x + 1, POINTER.y)
    expect(await framesUntilClear(page, shownCount(page, POINTER), VANISH_FRAMES)).toBeGreaterThan(0)
  })

  test('after three throws it leaves nothing behind, and the next idle animation comes only once the pointer moves', async ({ page }) => {
    test.setTimeout(60_000)
    await open(page, '/')
    await restOn(page, '#experience', 'experience')
    const run = await runUntilGone(page, POINTER)
    expect(run.timedOut).toBe(false)
    const throws = throwsIn(run.frames, THROW_SHAPE)
    expect(throws).toHaveLength(THROWS)
    expect(run.frames.findLastIndex((counts) => counts.body > 0)).toBeGreaterThan(throws.at(-1).end)
    const after = await idleFrames(page, POINTER, { limit: RETURN_WATCH_MS })
    expect(most(after.frames, 'body')).toBe(0)
    expect(most(after.frames, 'blue')).toBe(0)
    expect(most(after.frames, 'litAway')).toBe(0)
    await page.mouse.move(POINTER.x + 1, POINTER.y)
    await chessAppears(page)
  })

  test('each fireball meets the pointer ball and sets it off', async ({ page }) => {
    test.setTimeout(60_000)
    await open(page, '/')
    await restOn(page, '#experience', 'experience')
    const run = await runUntilGone(page, POINTER)
    expect(run.timedOut).toBe(false)
    const throws = throwsIn(run.frames, THROW_SHAPE)
    expect(throws).toHaveLength(THROWS)
    for (const { start, end } of throws) {
      expect(run.frames[start].gapBlue).toBeGreaterThan(0)
      expect(most(run.frames.slice(start, end + 1), 'fireNear')).toBeGreaterThan(0)
      expect(explosionAfter(run.frames, start)).toBeGreaterThan(start)
    }
  })

  test('a press held still neither makes it vanish nor stops its throws', async ({ page }) => {
    test.setTimeout(45_000)
    await open(page, '/')
    await restOn(page, '#experience', 'experience')
    await page.mouse.down()
    const run = await idleFrames(page, POINTER, { limit: HELD_WATCH_MS })
    await page.mouse.up()
    const arrived = run.frames.findIndex((counts) => counts.body > 0)
    expect(arrived).toBeGreaterThanOrEqual(0)
    expect(run.frames.slice(arrived).every((counts) => counts.body > 0)).toBe(true)
    expect(throwsIn(run.frames, THROW_SHAPE).length).toBeGreaterThan(0)
  })

  test('reduced motion switched on during the wind-up clears it within two frames without scattering', async ({ page }) => {
    test.setTimeout(60_000)
    await open(page, '/')
    await restOn(page, '#experience', 'experience')
    let caughtWindup = false
    for (let attempt = 0; attempt < SWITCH_ATTEMPTS && !caughtWindup; attempt++) {
      if (attempt > 0) await comeBack(page, attempt)
      caughtWindup = await switchWhileShown(page)
    }
    expect(caughtWindup).toBe(true)
  })

  test('never appears in the contact section', async ({ page }) => {
    await open(page, '/')
    await restOn(page, '#contact', 'contact', CONTACT_POINTER)
    expect(await mostLitFor(page, rowBandAwayFrom(page, CONTACT_POINTER), IDLE_WATCH_MS)).toBe(0)
  })
})

test.describe('idle character on a narrow screen', () => {
  test.use({ viewport: NARROW_VIEWPORT })

  test('with the pointer resting mid-screen it stays away or stands whole inside the edges', async ({ page }) => {
    await open(page, '/')
    await restOn(page, '#experience', 'experience', NARROW_POINTER)
    const run = await idleFrames(page, NARROW_POINTER, { limit: NARROW_WATCH_MS })
    const arrived = run.frames.some((counts) => counts.body > 0)
    const windup = windupFrames(run.frames)
    expect(windup.length > 0 || !arrived).toBe(true)
    const cut = windup.filter((counts) => counts.body !== poseBody('windup'))
    expect(cut.map((counts) => counts.body)).toEqual([])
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

  test('a press beside a section heading lights nothing', async ({ page }) => {
    await bringToTop(page, '#experience h2', SECTION_PRESS.y)
    await expectHeroOffScreen(page)
    const viewport = litIn(page, VIEWPORT)
    const resting = await mostLitOverFrames(page, viewport, WATCH_FRAMES)
    await pressHoldRelease(page, SECTION_PRESS, HOLD_FRAMES)
    expect(await mostLitOverFrames(page, viewport, WATCH_FRAMES)).toBe(resting)
  })
})
