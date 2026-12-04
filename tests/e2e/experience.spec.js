import { expect, test } from '@playwright/test'
import { experience } from '../../src/data/index.js'
import { open } from './site.js'

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const ACCENT = 'rgb(255, 74, 28)'
const SQUARE_TITLE = /^([A-Z]{3}) (\d{4}): (\d+) roles?$/

function squares(page) {
  return page.locator('#experience span[title]')
}

function roleRow(page, index) {
  return page.locator('#experience li').nth(index)
}

function monthIndex(year, month) {
  return year * 12 + month - 1
}

function spansOf(role, now) {
  return role.months.map((part) => [monthIndex(part.year, part.from), part.to === null ? now : monthIndex(part.year, part.to)])
}

function holds(spans, month) {
  return spans.some(([start, end]) => month >= start && month <= end)
}

function readSquares(page) {
  return squares(page).evaluateAll((elements) => elements.map((element) => ({ title: element.title, background: getComputedStyle(element).backgroundColor })))
}

function parseSquare(square) {
  const [, name, year, count] = square.title.match(SQUARE_TITLE)
  return { month: Number(year) * 12 + MONTHS.indexOf(name), count: Number(count), background: square.background }
}

async function nowIndex(page) {
  return page.evaluate(() => new Date().getFullYear() * 12 + new Date().getMonth())
}

async function litMonths(page) {
  return (await readSquares(page)).map(parseSquare).filter((square) => square.background === ACCENT).map((square) => square.month)
}

test.describe('Experience month squares', () => {
  test('one square per month so far, each counting the roles held that month', async ({ page }) => {
    await open(page, '/')
    const now = await nowIndex(page)
    const spans = experience.map((role) => spansOf(role, now))
    const shown = (await readSquares(page)).map(parseSquare)
    const first = Math.min(...spans.flat().map(([start]) => start))
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.map((square) => square.month)).toEqual(Array.from({ length: now - shown[0].month + 1 }, (_, k) => shown[0].month + k))
    expect(shown[0].month).toBeLessThanOrEqual(first)
    for (const square of shown) expect(square.count).toBe(spans.filter((roleSpans) => holds(roleSpans, square.month)).length)
  })

  test("hovering each role lights exactly that role's months", async ({ page }) => {
    await open(page, '/')
    const now = await nowIndex(page)
    for (const [index, role] of experience.entries()) {
      const spans = spansOf(role, now)
      const months = (await readSquares(page)).map(parseSquare).map((square) => square.month)
      const expected = months.filter((month) => holds(spans, month))
      await roleRow(page, index).hover()
      expect(expected.length).toBeGreaterThan(0)
      await expect.poll(() => litMonths(page)).toEqual(expected)
    }
  })
})
