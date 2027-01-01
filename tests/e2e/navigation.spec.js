import { expect, test } from '@playwright/test'
import {
  expectProofsClosed,
  expectProofsOpen,
  firstProject,
  heading,
  navLink,
  open,
  projectBySlug,
} from './site.js'

const LATER_ROW = projectBySlug('minishell')
const LAST_ROW = projectBySlug('philosophers')
const ROW_TOP = 150
const SECTION_OFFSET = 96
const MAX_TABS = 80
const SCROLL_REST_MS = 300
const REVEAL_SCROLL = 120

const TARGETS = [
  { name: 'Work', url: '/#work', section: '#work' },
  { name: 'Experience', url: '/#experience', section: '#experience' },
  { name: 'Contact', url: '/writing#contact', section: '#contact' },
]

function projectPath(project) {
  return `/project/${project.slug}`
}

function rowLink(page, project) {
  return page.locator(`#work a[href="${projectPath(project)}"]`).first()
}

function scrollY(page) {
  return page.evaluate(() => Math.round(window.scrollY))
}

function restingScrollY(page) {
  return page.evaluate((quiet) => new Promise((resolve) => {
    let timer = 0
    const rest = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        window.removeEventListener('scroll', rest)
        resolve(Math.round(window.scrollY))
      }, quiet)
    }
    window.addEventListener('scroll', rest, { passive: true })
    rest()
  }), SCROLL_REST_MS)
}

async function revealTopBar(page) {
  await restingScrollY(page)
  await page.mouse.wheel(0, -REVEAL_SCROLL)
  await expect(page.locator('[data-topbar]')).toHaveAttribute('data-reveal', 'shown')
  await expect(navLink(page, 'Home')).toBeInViewport({ ratio: 1 })
  return restingScrollY(page)
}

function workTop(page) {
  return page.locator('#work').evaluate((element) => Math.round(element.getBoundingClientRect().top))
}

function backLink(page, label) {
  return page.getByRole('link', { name: `← ${label}` })
}

async function placeNearTop(page, link) {
  await link.evaluate((element, top) => {
    const y = element.getBoundingClientRect().top + window.scrollY - top
    window.scrollTo(0, y)
  }, ROW_TOP)
  await expect(link).toBeInViewport()
  return scrollY(page)
}

async function expectReturnedTo(page, link, before) {
  await expect(link).toBeFocused()
  await expect(link).toBeInViewport()
  await expect.poll(() => scrollY(page), { timeout: 3_000 }).toBe(before)
}

async function openRowByFocus(page, project) {
  await rowLink(page, project).focus()
  await expectProofsOpen(page, project)
}

async function landsOnProject(page, project) {
  await expect(page).toHaveURL(projectPath(project))
  await expect(heading(page)).toContainText(project.title)
}

async function leaveThroughRow(page, project) {
  const before = await placeNearTop(page, rowLink(page, project))
  await rowLink(page, project).click()
  await landsOnProject(page, project)
  return before
}

async function returnsToRow(page, project, url) {
  await page.goBack()
  await expect(page).toHaveURL(url)
  await expect(rowLink(page, project)).toBeFocused()
  await expect(rowLink(page, project)).toBeInViewport()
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
    await leaveThroughRow(page, firstProject)
    await returnsToRow(page, firstProject, '/')
  })

  test('Back restores the exact scroll position and the row that was open', async ({ page }) => {
    await open(page, '/')
    await openRowByFocus(page, LATER_ROW)
    await expectProofsClosed(page, firstProject)
    const before = await leaveThroughRow(page, LATER_ROW)
    await returnsToRow(page, LATER_ROW, '/')
    await expect.poll(() => scrollY(page), { timeout: 3_000 }).toBe(before)
    await expectProofsOpen(page, LATER_ROW)
    await expectProofsClosed(page, firstProject)
  })

  test('Back to a /#work entry returns to the row, not to the top of the section', async ({ page }) => {
    await open(page, '/#work')
    await expect.poll(() => workTop(page)).toBe(SECTION_OFFSET)
    await openRowByFocus(page, LAST_ROW)
    const before = await leaveThroughRow(page, LAST_ROW)
    await returnsToRow(page, LAST_ROW, '/#work')
    await expect.poll(() => scrollY(page), { timeout: 3_000 }).toBe(before)
    await expectProofsOpen(page, LAST_ROW)
  })

  test('Home in the top bar from a project page starts Home at the top with the first row open', async ({ page }) => {
    await open(page, '/')
    await openRowByFocus(page, LATER_ROW)
    await leaveThroughRow(page, LATER_ROW)
    await navLink(page, 'Home').click()
    await expect(page).toHaveURL('/')
    await expect(heading(page)).toBeInViewport()
    await expect.poll(() => scrollY(page), { timeout: 3_000 }).toBe(0)
    await expectProofsOpen(page, firstProject)
    await expectProofsClosed(page, LATER_ROW)
  })

  test('Home in the top bar on Home goes back to the top and clears the hash', async ({ page }) => {
    await open(page, '/')
    await navLink(page, 'Experience').click()
    await expect(page).toHaveURL('/#experience')
    await expect.poll(() => scrollY(page), { timeout: 3_000 }).toBeGreaterThan(200)
    await navLink(page, 'Home').focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/')
    await expect.poll(() => scrollY(page), { timeout: 3_000 }).toBe(0)
    await expect(heading(page)).toBeInViewport()
  })

  test('a modified click on Home on Home does not jump to the top or clear the hash', async ({ page }) => {
    await open(page, '/')
    await navLink(page, 'Experience').click()
    await expect(page).toHaveURL('/#experience')
    await expect.poll(() => scrollY(page), { timeout: 3_000 }).toBeGreaterThan(200)
    expect(await revealTopBar(page)).toBeGreaterThan(200)
    const modifier = process.platform === 'darwin' ? 'Meta' : 'Control'
    await navLink(page, 'Home').click({ modifiers: [modifier] })
    await expect(page).toHaveURL('/#experience')
    expect(await scrollY(page)).toBeGreaterThan(200)
  })

  test('"← Work" from a later row returns to that row, still open, where it was left', async ({ page }) => {
    await open(page, '/')
    await openRowByFocus(page, LATER_ROW)
    const before = await leaveThroughRow(page, LATER_ROW)
    await backLink(page, 'Work').dispatchEvent('click')
    await expect(page).toHaveURL('/')
    await expectReturnedTo(page, rowLink(page, LATER_ROW), before)
    await expectProofsOpen(page, LATER_ROW)
    await expectProofsClosed(page, firstProject)
  })

  test('the keyboard reaches a row through the skip link and opens it', async ({ page }) => {
    await open(page, '/')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#content')).toBeFocused()
    await tabTo(page, projectPath(firstProject))
    await page.keyboard.press('Enter')
    await landsOnProject(page, firstProject)
    await expect(heading(page)).toBeFocused()
    await returnsToRow(page, firstProject, '/')
  })
})

test.describe('project page source', () => {
  test('a public project has a GitHub button to its repository and a private one has none', async ({ page }) => {
    await open(page, `/project/${LATER_ROW.slug}`)
    const button = page.getByRole('link', { name: 'View on GitHub' })
    await expect(button).toHaveAttribute('href', LATER_ROW.source)
    await expect(button).toHaveAttribute('target', '_blank')
    await open(page, `/project/${projectBySlug('minirt').slug}`)
    await expect(page.getByRole('link', { name: 'View on GitHub' })).toHaveCount(0)
    await expect(page.getByText('Private', { exact: true })).toBeVisible()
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

test.describe('top bar current page', () => {
  test('Home is current at the top of Home, and Work only on its section and on project pages', async ({ page }) => {
    await open(page, '/')
    await expect(navLink(page, 'Home')).toHaveAttribute('aria-current', 'page')
    await expect(navLink(page, 'Work')).not.toHaveAttribute('aria-current', 'page')
    await navLink(page, 'Work').click()
    await expect(page).toHaveURL('/#work')
    await expect(navLink(page, 'Work')).toHaveAttribute('aria-current', 'page')
    await expect(navLink(page, 'Home')).not.toHaveAttribute('aria-current', 'page')
    await open(page, `/project/${LATER_ROW.slug}`)
    await expect(navLink(page, 'Work')).toHaveAttribute('aria-current', 'page')
  })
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
