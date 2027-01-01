import { expect } from '@playwright/test'
import { paper, person, posts, projects } from '../../src/data/index.js'

export const MISSING = "I couldn't find this page."

export const ROUTES = [
  { path: '/', heading: person.headline.split('\n')[0] },
  ...projects.map((p) => ({ path: `/project/${p.slug}`, heading: p.title })),
  { path: '/writing', heading: 'Writing' },
  ...posts.map((p) => ({ path: `/writing/${p.slug}`, heading: p.title })),
  { path: `/writing/${paper.slug}`, heading: paper.title },
  { path: '/no-such-page', heading: MISSING },
  { path: '/project/no-such-project', heading: MISSING },
  { path: '/writing/the-cheapest-move', heading: MISSING },
]

export const firstProject = projects[0]

export function projectBySlug(slug) {
  return projects.find((project) => project.slug === slug)
}

export function workRow(page, project) {
  return page.locator('#work li').filter({ has: page.locator(`a[href="/project/${project.slug}"]`) }).first()
}

function proofs(page, project) {
  return workRow(page, project).locator('div:has(> ul)')
}

function proofsHeight(page, project) {
  return proofs(page, project).evaluate((element) => element.getBoundingClientRect().height)
}

export async function expectProofsOpen(page, project) {
  await expect(proofs(page, project)).not.toHaveAttribute('inert')
  await expect(proofs(page, project)).toHaveCSS('opacity', '1')
  await expect.poll(() => proofsHeight(page, project)).toBeGreaterThan(0)
  await expect(proofs(page, project)).toContainText(project.proofs[0].claim)
}

export async function expectProofsClosed(page, project) {
  await expect(proofs(page, project)).toHaveAttribute('inert')
  await expect.poll(() => proofsHeight(page, project)).toBe(0)
}

export function loaderCover(page) {
  return page.locator('.loader-cover')
}

export function heading(page) {
  return page.getByRole('heading', { level: 1 })
}

export function navLink(page, name) {
  return page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: new RegExp(`^${name}`) })
}

export async function runStarted(page) {
  await loaderCover(page).waitFor({ state: 'attached' })
  await page.locator('.tool-strip[data-open]').waitFor({ state: 'attached' })
}

export async function skipLoader(page) {
  await runStarted(page)
  await page.keyboard.press('Shift')
  await expect(loaderCover(page)).toHaveCount(0)
}

export async function settled(page) {
  await expect(page.locator('[data-build]')).toHaveCount(0)
  await expect(page.locator('.page-body')).toHaveCSS('opacity', '1')
}

export async function goToFirstRun(page, path) {
  await page.goto(path, { waitUntil: 'domcontentloaded' })
  await runStarted(page)
}

export async function open(page, path) {
  await page.goto(path, { waitUntil: 'domcontentloaded' })
  await skipLoader(page)
  await page.waitForLoadState('load')
  await settled(page)
  await expect(heading(page)).toBeVisible()
}

export function watchErrors(page) {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

const FRAME_BUDGET_MS = 100
const FRAME_SLACK_MS = 2_000

export function frameLimit(count) {
  return count * FRAME_BUDGET_MS + FRAME_SLACK_MS
}

export function frames(page, count) {
  return page.evaluate(
    ({ wanted, limit }) =>
      new Promise((done, fail) => {
        let left = wanted
        const timer = setTimeout(() => fail(new Error(`${wanted} frames did not arrive within ${limit} ms`)), limit)
        const tick = () => {
          left -= 1
          if (left > 0) return requestAnimationFrame(tick)
          clearTimeout(timer)
          done()
        }
        requestAnimationFrame(tick)
      }),
    { wanted: count, limit: frameLimit(count) },
  )
}

export function heroBottom(page) {
  return page.locator('[data-grid-zone="hero"]').evaluate((element) => element.getBoundingClientRect().bottom)
}

export async function expectHeroOffScreen(page) {
  expect(await heroBottom(page)).toBeLessThanOrEqual(0)
}
