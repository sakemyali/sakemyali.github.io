import { expect, test } from '@playwright/test'
import { mostLitInFrames } from './grid.js'
import { frames, open, projectBySlug } from './site.js'

const OPTIONS = projectBySlug('options-pricing')
const [FIRST, SECOND] = OPTIONS.sections[0].blocks
const WATCH_FRAMES = 40
const BELOW = 70
const SPREAD = 200
const BACKGROUND_X = 1150

function paragraph(page, block) {
  return page.locator('p', { hasText: block.text.slice(0, 40) })
}

async function showParagraphs(page) {
  await open(page, `/project/${OPTIONS.slug}`)
  await paragraph(page, FIRST).evaluate((element) => element.scrollIntoView({ block: 'center' }))
  await frames(page, 10)
  const first = await paragraph(page, FIRST).boundingBox()
  const second = await paragraph(page, SECOND).boundingBox()
  return { first, line: first.y + 10, gap: (first.y + first.height + second.y) / 2 }
}

function litBelow(page, first, y) {
  return mostLitInFrames(page, [first.x - 80, y + BELOW, first.width + 160, SPREAD], WATCH_FRAMES)
}

function selectedText(page) {
  return page.evaluate(() => String(document.getSelection()))
}

async function click(page, x, y) {
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.up()
}

test.describe('text selection and the grid press', () => {
  test('dragging across a paragraph selects its words and sets off nothing', async ({ page }) => {
    const { first, line } = await showParagraphs(page)
    await page.mouse.move(first.x + 5, line)
    await page.mouse.down()
    await page.mouse.move(first.x + 300, line, { steps: 15 })
    await page.mouse.up()
    expect((await selectedText(page)).length).toBeGreaterThan(10)
    expect(await litBelow(page, first, line)).toBe(0)
  })

  test('a press that starts in a gap and turns into a selection sets off nothing', async ({ page }) => {
    const { first, line, gap } = await showParagraphs(page)
    await page.mouse.move(first.x + 300, gap)
    await page.mouse.down()
    await page.mouse.move(first.x + 5, line, { steps: 15 })
    await page.mouse.up()
    expect((await selectedText(page)).length).toBeGreaterThan(10)
    expect(await litBelow(page, first, gap)).toBe(0)
  })

  test('double-clicking a word selects it and sets off nothing', async ({ page }) => {
    const { first, line } = await showParagraphs(page)
    await page.mouse.move(first.x + 20, line)
    await page.mouse.dblclick(first.x + 20, line)
    expect((await selectedText(page)).trim().length).toBeGreaterThan(0)
    expect(await litBelow(page, first, line)).toBe(0)
  })

  test('clicking empty background still explodes', async ({ page }) => {
    const { first, gap } = await showParagraphs(page)
    await click(page, BACKGROUND_X, gap)
    expect(await litBelow(page, first, gap)).toBeGreaterThan(500)
  })

  test('clicking the gap between two paragraphs still explodes', async ({ page }) => {
    const { first, gap } = await showParagraphs(page)
    await click(page, first.x + 300, gap)
    expect(await selectedText(page)).toBe('')
    expect(await litBelow(page, first, gap)).toBeGreaterThan(500)
  })
})
