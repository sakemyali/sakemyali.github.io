import { expect, test } from '@playwright/test'
import { litHash, pressHoldRelease } from './grid.js'
import { frames, open } from './site.js'

const MAP_SPACING = 3
const SAMPLES = 10
const SAMPLE_FRAMES = 6
const SETTLE_FRAMES = 10
const PRESS = { x: 1000, y: 560 }
const HOLD_FRAMES = 30
const WATCH_FRAMES = 45

async function distinctPictures(page) {
  const seen = new Set()
  for (let k = 0; k < SAMPLES; k++) {
    seen.add(await picture(page))
    await frames(page, SAMPLE_FRAMES)
  }
  return seen.size
}

function picture(page) {
  return litHash(page, MAP_SPACING)
}

async function samePictureFor(page, resting, frameCount) {
  for (let k = 0; k < frameCount; k++) {
    await frames(page, 1)
    if ((await picture(page)) !== resting) return false
  }
  return true
}

test.describe('reduced motion switched while the home page is open', () => {
  test('the hero field stops, a press lights nothing, and the field moves again when it is turned off', async ({ page }) => {
    await open(page, '/')
    expect(await distinctPictures(page)).toBeGreaterThan(1)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await frames(page, SETTLE_FRAMES)
    expect(await distinctPictures(page)).toBe(1)
    const resting = await picture(page)
    await pressHoldRelease(page, PRESS, HOLD_FRAMES)
    expect(await samePictureFor(page, resting, WATCH_FRAMES)).toBe(true)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await frames(page, SETTLE_FRAMES)
    expect(await distinctPictures(page)).toBeGreaterThan(1)
  })
})
