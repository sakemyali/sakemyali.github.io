import { expect, test } from '@playwright/test'
import { litIn, litPixels, mostLitOverFrames, pressHoldRelease } from './grid.js'
import { idleFrames } from './idle.js'
import { frames, navLink, open } from './site.js'

const PRESS = { x: 150, y: 500 }
const PRESS_BOX = [0, 260, 420, 540]
const TRAIL = { from: { x: 60, y: 300 }, to: { x: 330, y: 300 } }
const TRAIL_BOX = [20, 250, 300, 100]
const AWAY = { x: 1220, y: 760 }
const RING_BOX = [500, 300, 400, 400]
const HOLD_FRAMES = 30
const LONG_HOLD_FRAMES = 90
const RING_GROWTH = 1_000
const WATCH_FRAMES = 45
const REST_MS = 8_000
const IDLE_POINTER = { x: 900, y: 420 }
const SECTION_TOP = 200
const IDLE_WATCH_MS = 6_000

function trailSwitch(page) {
  return page.locator('[data-topbar]').getByRole('switch', { name: 'Trail' })
}

async function drawTrail(page) {
  await page.mouse.move(TRAIL.from.x, TRAIL.from.y)
  await page.mouse.move(TRAIL.to.x, TRAIL.to.y, { steps: 30 })
}

async function backToRest(page, box) {
  await page.mouse.move(AWAY.x, AWAY.y)
  await expect.poll(() => litPixels(page, box), { timeout: REST_MS }).toBe(0)
}

async function expectTrailAndPressLight(page) {
  await drawTrail(page)
  await expect.poll(() => litPixels(page, TRAIL_BOX)).toBeGreaterThan(0)
  await backToRest(page, TRAIL_BOX)
  await pressHoldRelease(page, PRESS, HOLD_FRAMES)
  await expect.poll(() => litPixels(page, PRESS_BOX)).toBeGreaterThan(1_000)
  await backToRest(page, PRESS_BOX)
}

async function expectTrailAndPressDark(page) {
  await drawTrail(page)
  expect(await mostLitOverFrames(page, litIn(page, TRAIL_BOX), WATCH_FRAMES)).toBe(0)
  await page.mouse.click(PRESS.x, PRESS.y)
  expect(await mostLitOverFrames(page, litIn(page, PRESS_BOX), WATCH_FRAMES)).toBe(0)
  await pressHoldRelease(page, PRESS, HOLD_FRAMES)
  expect(await mostLitOverFrames(page, litIn(page, PRESS_BOX), WATCH_FRAMES)).toBe(0)
}

async function ringGrowth(page, duringHold) {
  await page.mouse.move(PRESS.x, PRESS.y)
  await page.mouse.down()
  await frames(page, LONG_HOLD_FRAMES)
  await duringHold()
  const before = await litPixels(page, RING_BOX)
  await page.mouse.up()
  return (await mostLitOverFrames(page, litIn(page, RING_BOX), WATCH_FRAMES)) - before
}

async function turn(page, on) {
  await trailSwitch(page).click()
  await expect(trailSwitch(page)).toHaveAttribute('aria-checked', String(on))
}

test.describe('trail switch', () => {
  test('sits at the right end of the top bar, starts on and works from the keyboard', async ({ page }) => {
    await open(page, '/no-such-page')
    await expect(trailSwitch(page)).toHaveAttribute('aria-checked', 'true')
    await expect(trailSwitch(page)).toHaveText('Trail')
    const navRight = await page.locator('[data-topbar] nav').evaluate((nav) => Math.max(...[...nav.querySelectorAll('a')].map((link) => link.getBoundingClientRect().right)))
    const box = await trailSwitch(page).boundingBox()
    const barRight = await page.locator('[data-topbar]').evaluate((bar) => bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight))
    expect(box.x).toBeGreaterThan(navRight)
    expect(Math.abs(box.x + box.width - barRight)).toBeLessThanOrEqual(1)
    await trailSwitch(page).focus()
    await page.keyboard.press('Space')
    await expect(trailSwitch(page)).toHaveAttribute('aria-checked', 'false')
    await expect(trailSwitch(page)).toHaveCSS('outline-style', 'solid')
    await page.keyboard.press('Enter')
    await expect(trailSwitch(page)).toHaveAttribute('aria-checked', 'true')
  })

  test('on a wide screen the bar spans the whole window and the knob slides with the state', async ({ page }) => {
    await page.setViewportSize({ width: 1728, height: 900 })
    await open(page, '/no-such-page')
    const bar = await page.locator('[data-topbar]').boundingBox()
    expect(bar.x).toBe(0)
    expect(bar.width).toBe(1728)
    const knob = trailSwitch(page).locator('.trail-knob')
    const onX = (await knob.boundingBox()).x
    await turn(page, false)
    await expect.poll(async () => onX - (await knob.boundingBox()).x).toBe(12)
  })

  test('in forced colours the knob still shows against its track in both states', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await open(page, '/no-such-page')
    const colours = () => trailSwitch(page).evaluate((element) => [element.querySelector('.trail-track'), element.querySelector('.trail-knob')].map((part) => getComputedStyle(part).backgroundColor))
    const [onTrack, onKnob] = await colours()
    expect(onKnob).not.toBe(onTrack)
    await turn(page, false)
    const [offTrack, offKnob] = await colours()
    expect(offKnob).not.toBe(offTrack)
  })

  test('off stops the trail and the press, stays off after a reload, and on brings both back', async ({ page }) => {
    await open(page, '/no-such-page')
    await expectTrailAndPressLight(page)
    await turn(page, false)
    await expectTrailAndPressDark(page)
    await open(page, '/no-such-page')
    await expect(trailSwitch(page)).toHaveAttribute('aria-checked', 'false')
    await expectTrailAndPressDark(page)
    await turn(page, true)
    await open(page, '/no-such-page')
    await expect(trailSwitch(page)).toHaveAttribute('aria-checked', 'true')
    await expectTrailAndPressLight(page)
  })

  test('the hero hint about the trail hides while the trail is off', async ({ page }) => {
    await open(page, '/')
    const hint = page.locator('.trail-hint')
    await expect(hint).toBeVisible()
    await turn(page, false)
    await expect(hint).toBeHidden()
  })

  test('the choice carries to other pages', async ({ page }) => {
    await open(page, '/no-such-page')
    await turn(page, false)
    await navLink(page, 'Writing').click()
    await expect(page).toHaveURL('/writing')
    await expect(trailSwitch(page)).toHaveAttribute('aria-checked', 'false')
  })

  test('turning it off during a held press drops the press without a ring', async ({ page }) => {
    await open(page, '/no-such-page')
    const fired = await ringGrowth(page, async () => {})
    await backToRest(page, PRESS_BOX)
    await backToRest(page, RING_BOX)
    const dropped = await ringGrowth(page, async () => {
      await trailSwitch(page).evaluate((element) => element.click())
      await expect(trailSwitch(page)).toHaveAttribute('aria-checked', 'false')
    })
    expect(fired).toBeGreaterThan(RING_GROWTH)
    expect(dropped).toBeLessThan(fired / 20)
  })

  test('off keeps the idle character away from a resting pointer', async ({ page }) => {
    await open(page, '/')
    await turn(page, false)
    await page.locator('#experience').evaluate((element, offset) => {
      window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - offset)
    }, SECTION_TOP)
    await frames(page, 4)
    await page.mouse.move(IDLE_POINTER.x, IDLE_POINTER.y)
    const { frames: seen } = await idleFrames(page, IDLE_POINTER, { limit: IDLE_WATCH_MS })
    expect(Math.max(0, ...seen.map((counts) => counts.body + counts.blue))).toBe(0)
  })
})

test.describe('trail switch with reduced motion', () => {
  test('nothing lights whichever way it is set', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/no-such-page')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await turn(page, false)
    await turn(page, true)
    await drawTrail(page)
    expect(await mostLitOverFrames(page, litIn(page, TRAIL_BOX), WATCH_FRAMES)).toBe(0)
    await pressHoldRelease(page, PRESS, HOLD_FRAMES)
    expect(await mostLitOverFrames(page, litIn(page, PRESS_BOX), WATCH_FRAMES)).toBe(0)
  })
})
