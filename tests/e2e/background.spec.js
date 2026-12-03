import { expect, test } from '@playwright/test'
import { frames, open } from './site.js'

const PITCH = 9
const PRESS = { x: 150, y: 500 }
const PRESS_BOX = [0, 260, 420, 540]
const TRAIL = { from: { x: 60, y: 300 }, to: { x: 330, y: 300 } }
const TRAIL_BOX = [20, 250, 300, 100]
const AWAY = { x: 1220, y: 760 }
const REST_MS = 8_000
const WATCH_FRAMES = 45

async function litPixels(page, box) {
  return page.evaluate(([x, y, w, h]) => {
    const canvas = document.querySelector('canvas.page-grid')
    const data = canvas.getContext('2d').getImageData(x, y, w, h).data
    const isRest = (i) =>
      (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255) ||
      (data[i] === 250 && data[i + 1] === 250 && data[i + 2] === 248)
    let lit = 0
    for (let i = 0; i < data.length; i += 4) if (!isRest(i)) lit++
    return lit
  }, box)
}

async function mostLitOverFrames(page, box, count) {
  let most = 0
  for (let k = 0; k < count; k++) {
    await frames(page, 1)
    most = Math.max(most, await litPixels(page, box))
  }
  return most
}

async function offPattern(page, line) {
  return page.evaluate(
    ({ horizontal, at, pitch }) => {
      const canvas = document.querySelector('canvas.page-grid')
      const length = horizontal ? canvas.width : canvas.height
      const box = horizontal ? [0, at, length, 1] : [at, 0, 1, length]
      const data = canvas.getContext('2d').getImageData(...box).data
      const want = (k) => (k % pitch === pitch - 1 ? [250, 250, 248] : [255, 255, 255])
      const off = []
      for (let k = 0; k < length; k++) {
        const got = [data[k * 4], data[k * 4 + 1], data[k * 4 + 2]]
        if (got.join() !== want(k).join()) off.push(`${k}: ${got.join()}`)
      }
      return off
    },
    { ...line, pitch: PITCH },
  )
}

async function pressHoldRelease(page) {
  await page.mouse.move(PRESS.x, PRESS.y)
  await page.mouse.down()
  await frames(page, 30)
  await page.mouse.up()
}

async function drawTrail(page) {
  await page.mouse.move(TRAIL.from.x, TRAIL.from.y)
  await page.mouse.move(TRAIL.to.x, TRAIL.to.y, { steps: 30 })
}

async function moveAway(page) {
  await page.mouse.move(AWAY.x, AWAY.y)
}

async function backToRest(page, box) {
  await expect
    .poll(() => litPixels(page, box), { timeout: REST_MS })
    .toBe(0)
}

test.describe('background grid', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, '/no-such-page')
  })

  test('at rest shows white cells and hairlines at the grid pitch', async ({ page }) => {
    expect(await offPattern(page, { horizontal: true, at: 3 })).toEqual([])
    expect(await offPattern(page, { horizontal: false, at: 3 })).toEqual([])
  })

  test('press, hold and release lights cells, then the grid rests', async ({ page }) => {
    expect(await litPixels(page, PRESS_BOX)).toBe(0)
    await pressHoldRelease(page)
    await expect.poll(() => litPixels(page, PRESS_BOX)).toBeGreaterThan(1_000)
    await moveAway(page)
    await backToRest(page, PRESS_BOX)
  })

  test('the pointer trail lights cells and fades', async ({ page }) => {
    await drawTrail(page)
    await expect.poll(() => litPixels(page, TRAIL_BOX)).toBeGreaterThan(0)
    await moveAway(page)
    await backToRest(page, TRAIL_BOX)
  })
})

test.describe('background grid with reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/no-such-page')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('nothing lights on press or pointer movement', async ({ page }) => {
    await pressHoldRelease(page)
    await drawTrail(page)
    expect(await mostLitOverFrames(page, PRESS_BOX, WATCH_FRAMES)).toBe(0)
    expect(await offPattern(page, { horizontal: true, at: 3 })).toEqual([])
  })
})
