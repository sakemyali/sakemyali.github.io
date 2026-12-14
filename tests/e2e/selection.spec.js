import { expect, test } from '@playwright/test'
import { mostLitInFrames } from './grid.js'
import { frames, open, projectBySlug } from './site.js'

const OPTIONS = projectBySlug('options-pricing')
const CODE = OPTIONS.sections.flatMap((section) => section.blocks).find((block) => block.type === 'code')
const FIRST = OPTIONS.sections.find((section) => section.blocks.includes(CODE)).blocks.find((block) => block.type === 'p')
const BLANK_LINE = CODE.lines.indexOf('')
const WATCH_FRAMES = 40
const BELOW = 70
const SPREAD = 200
const BACKGROUND_X = 1150

function paragraph(page, block) {
  return page.locator('p', { hasText: block.text.slice(0, 40) })
}

function codeSample(page) {
  return page.locator('figure').filter({ hasText: CODE.file })
}

async function showParagraphAndCode(page) {
  await open(page, `/project/${OPTIONS.slug}`)
  await paragraph(page, FIRST).evaluate((element) => element.scrollIntoView({ block: 'center' }))
  await frames(page, 10)
  const first = await paragraph(page, FIRST).boundingBox()
  const second = await codeSample(page).boundingBox()
  return { first, line: first.y + 10, gap: (first.y + first.height + second.y) / 2 }
}

function litBelow(page, first, y) {
  return mostLitInFrames(page, [first.x - 80, y + BELOW, first.width + 160, SPREAD], WATCH_FRAMES)
}

function litAround(page, x, y) {
  return mostLitInFrames(page, [x - SPREAD / 2, y - SPREAD / 2, SPREAD, SPREAD], WATCH_FRAMES)
}

function selectedText(page) {
  return page.evaluate(() => String(document.getSelection()))
}

function selectWord(page, block) {
  return paragraph(page, block).evaluate((element) => {
    const range = document.createRange()
    range.setStart(element.firstChild, 3)
    range.setEnd(element.firstChild, 9)
    document.getSelection().removeAllRanges()
    document.getSelection().addRange(range)
  })
}

function dispatchPress(page, point, end) {
  return page.evaluate(
    ({ x, y, type }) => {
      const target = document.elementFromPoint(x, y)
      const init = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerType: 'touch', isPrimary: true }
      target.dispatchEvent(new PointerEvent('pointerdown', init))
      target.dispatchEvent(new PointerEvent(type, init))
    },
    { ...point, type: end },
  )
}

async function click(page, x, y) {
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.up()
}

test.describe('text selection and the grid press', () => {
  test('dragging across a paragraph selects its words and sets off nothing', async ({ page }) => {
    const { first, line } = await showParagraphAndCode(page)
    await page.mouse.move(first.x + 5, line)
    await page.mouse.down()
    await page.mouse.move(first.x + 300, line, { steps: 15 })
    await page.mouse.up()
    expect((await selectedText(page)).length).toBeGreaterThan(10)
    expect(await litBelow(page, first, line)).toBe(0)
  })

  test('a press that starts in a gap and turns into a selection sets off nothing', async ({ page }) => {
    const { first, line, gap } = await showParagraphAndCode(page)
    await page.mouse.move(first.x + 300, gap)
    await page.mouse.down()
    await page.mouse.move(first.x + 5, line, { steps: 15 })
    await page.mouse.up()
    expect((await selectedText(page)).length).toBeGreaterThan(10)
    expect(await litBelow(page, first, gap)).toBe(0)
  })

  test('double-clicking a word selects it and sets off nothing', async ({ page }) => {
    const { first, line } = await showParagraphAndCode(page)
    await page.mouse.move(first.x + 20, line)
    await page.mouse.dblclick(first.x + 20, line)
    expect((await selectedText(page)).trim().length).toBeGreaterThan(0)
    expect(await litBelow(page, first, line)).toBe(0)
  })

  test('clicking empty background still explodes', async ({ page }) => {
    const { gap } = await showParagraphAndCode(page)
    await click(page, BACKGROUND_X, gap)
    expect(await litAround(page, BACKGROUND_X, gap)).toBeGreaterThan(100)
  })

  test('the second click of a double click on empty background explodes too', async ({ page }) => {
    const { gap } = await showParagraphAndCode(page)
    await page.mouse.move(BACKGROUND_X, gap)
    await page.mouse.down({ clickCount: 2 })
    await page.mouse.up({ clickCount: 2 })
    expect(await selectedText(page)).toBe('')
    expect(await litAround(page, BACKGROUND_X, gap)).toBeGreaterThan(100)
  })

  test('a double click in a gap that drags into a paragraph selects words and sets off nothing', async ({ page }) => {
    const { first, line, gap } = await showParagraphAndCode(page)
    await click(page, first.x + 300, gap)
    await page.mouse.down({ clickCount: 2 })
    await page.mouse.move(first.x + 5, line, { steps: 15 })
    await page.mouse.up({ clickCount: 2 })
    await frames(page, 60)
    expect((await selectedText(page)).trim().length).toBeGreaterThan(10)
    expect(await litBelow(page, first, gap)).toBe(0)
  })

  test('clicking the gap between a paragraph and the code sample still explodes', async ({ page }) => {
    const { first, gap } = await showParagraphAndCode(page)
    await click(page, first.x + 300, gap)
    expect(await selectedText(page)).toBe('')
    expect(await litBelow(page, first, gap)).toBeGreaterThan(500)
  })

  test('a tap on blank space explodes while an old selection is still showing', async ({ page }) => {
    const { first, gap } = await showParagraphAndCode(page)
    await selectWord(page, FIRST)
    await dispatchPress(page, { x: first.x + 300, y: gap }, 'pointerup')
    expect((await selectedText(page)).length).toBeGreaterThan(0)
    expect(await litBelow(page, first, gap)).toBeGreaterThan(500)
  })

  test('a press cancelled by the browser, as when a touch turns into a scroll, sets off nothing', async ({ page }) => {
    const { first, gap } = await showParagraphAndCode(page)
    await dispatchPress(page, { x: first.x + 300, y: gap }, 'pointercancel')
    expect(await litBelow(page, first, gap)).toBe(0)
  })

  test('clicking the blank line of a code sample still explodes', async ({ page }) => {
    expect(BLANK_LINE).toBeGreaterThan(0)
    await open(page, `/project/${OPTIONS.slug}`)
    const blank = codeSample(page).locator('pre code').nth(BLANK_LINE)
    await blank.evaluate((element) => element.scrollIntoView({ block: 'center' }))
    await frames(page, 10)
    const box = await blank.boundingBox()
    const point = { x: box.x + 2, y: box.y + box.height / 2 }
    await click(page, point.x, point.y)
    expect(await litAround(page, point.x, point.y)).toBeGreaterThan(100)
  })
})
