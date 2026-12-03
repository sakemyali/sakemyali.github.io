import { expect, test } from '@playwright/test'
import { firstProject, heading, navLink, open } from './site.js'

const PROJECT_PATH = `/project/${firstProject.slug}`
const ROW_TOP = 150
const MAX_TABS = 80

const TARGETS = [
  { name: 'Work', url: '/#work', section: '#work' },
  { name: 'Experience', url: '/#experience', section: '#experience' },
  { name: 'Contact', url: '/writing#contact', section: '#contact' },
]

function rowLink(page) {
  return page.locator(`#work a[href="${PROJECT_PATH}"]`).first()
}

function scrollY(page) {
  return page.evaluate(() => Math.round(window.scrollY))
}

async function placeRowNearTop(page) {
  await rowLink(page).evaluate((el, top) => {
    const y = el.getBoundingClientRect().top + window.scrollY - top
    window.scrollTo(0, y)
  }, ROW_TOP)
  await expect(rowLink(page)).toBeInViewport()
  return scrollY(page)
}

async function landsOnProject(page) {
  await expect(page).toHaveURL(PROJECT_PATH)
  await expect(heading(page)).toContainText(firstProject.title)
}

async function returnsToRow(page) {
  await page.goBack()
  await expect(page).toHaveURL('/')
  await expect(rowLink(page)).toBeFocused()
  await expect(rowLink(page)).toBeInViewport()
}

function focusedHref(page) {
  return page.evaluate(() => document.activeElement?.getAttribute('href'))
}

async function tabTo(page, href) {
  for (let k = 0; k < MAX_TABS; k++) {
    await page.keyboard.press('Tab')
    if ((await focusedHref(page)) === href) return
  }
  throw new Error(`Tab never reached ${href}`)
}

async function reachesSection(page, target) {
  await navLink(page, target.name).click()
  await expect(page).toHaveURL(target.url)
  await expect(page.locator(target.section)).toBeInViewport()
}

test.describe('project rows', () => {
  test('a click on a row opens its project and Back returns to the row', async ({ page }) => {
    await open(page, '/')
    await placeRowNearTop(page)
    await rowLink(page).click()
    await landsOnProject(page)
    await returnsToRow(page)
  })

  test('Back restores the exact scroll position', async ({ page }) => {
    await open(page, '/')
    const before = await placeRowNearTop(page)
    await rowLink(page).click()
    await landsOnProject(page)
    await page.goBack()
    await expect(rowLink(page)).toBeFocused()
    await expect.poll(() => scrollY(page), { timeout: 3_000 }).toBe(before)
  })

  test('the keyboard reaches a row through the skip link and opens it', async ({ page }) => {
    await open(page, '/')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#content')).toBeFocused()
    await tabTo(page, PROJECT_PATH)
    await page.keyboard.press('Enter')
    await landsOnProject(page)
    await expect(heading(page)).toBeFocused()
    await returnsToRow(page)
  })
})

test.describe('top bar', () => {
  for (const target of TARGETS) {
    test(`${target.name} reaches its section from another page`, async ({ page }) => {
      await open(page, '/writing')
      await reachesSection(page, target)
    })
  }
})

test.describe('top bar with reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  for (const target of TARGETS) {
    test(`${target.name} reaches its section from another page`, async ({ page }) => {
      await page.goto('/writing')
      await expect(heading(page)).toBeVisible()
      await reachesSection(page, target)
    })
  }
})
