import { expect, test } from '@playwright/test'
import { chessNow } from './chess.js'
import { framesUntilClear } from './grid.js'
import { idleNow } from './idle.js'
import { expectHeroOffScreen, frames, open } from './site.js'

const POINTER = { x: 900, y: 420 }
const SECTION_TOP = 200
const IDLE_MS = 4_000
const IDLE_WAIT_MS = IDLE_MS + 6_000
const PIECES_WAIT_MS = 8_000
const POLL_MS = 50
const CLEAR_FRAMES = 20
const POINTER_CLEARANCE = 27

async function restOnExperience(page) {
  await page.locator('#experience').first().evaluate((element, offset) => {
    window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - offset)
  }, SECTION_TOP)
  await frames(page, 4)
  await expectHeroOffScreen(page)
  await page.mouse.move(POINTER.x, POINTER.y)
}

function chessCount(page, key) {
  return async () => (await chessNow(page))[key]
}

async function chessShown(page) {
  const counts = await chessNow(page)
  return counts.board + counts.ink
}

test.describe('idle chess', () => {
  test('on the idle period after the fighter the board and pieces are drawn beside the pointer, and a pointer move clears them', async ({ page }) => {
    test.setTimeout(60_000)
    await open(page, '/')
    await restOnExperience(page)
    expect(await chessShown(page)).toBe(0)
    await expect.poll(async () => (await idleNow(page, POINTER)).body, { timeout: IDLE_WAIT_MS, intervals: [POLL_MS] }).toBeGreaterThan(0)
    expect(await chessShown(page)).toBe(0)
    await page.mouse.move(POINTER.x + 1, POINTER.y)
    await expect.poll(chessCount(page, 'board'), { timeout: IDLE_WAIT_MS, intervals: [POLL_MS] }).toBeGreaterThan(0)
    expect((await idleNow(page, POINTER)).body).toBe(0)
    await expect.poll(chessCount(page, 'ink'), { timeout: PIECES_WAIT_MS, intervals: [POLL_MS] }).toBeGreaterThan(0)
    const shown = await chessNow(page)
    expect(shown.right < POINTER.x - POINTER_CLEARANCE || shown.left > POINTER.x + POINTER_CLEARANCE).toBe(true)
    await page.mouse.move(POINTER.x + 2, POINTER.y)
    expect(await framesUntilClear(page, () => chessShown(page), CLEAR_FRAMES)).toBeGreaterThan(0)
  })
})
