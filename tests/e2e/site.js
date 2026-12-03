import { expect } from '@playwright/test'
import { person, posts, projects } from '../../src/data/index.js'

export const MISSING = 'This page does not exist.'

export const ROUTES = [
  { path: '/', heading: person.headline.split('\n')[0] },
  ...projects.map((p) => ({ path: `/project/${p.slug}`, heading: p.title })),
  { path: '/writing', heading: 'Writing' },
  ...posts.map((p) => ({ path: `/writing/${p.slug}`, heading: p.title })),
  { path: '/no-such-page', heading: MISSING },
  { path: '/project/no-such-project', heading: MISSING },
]

export const firstProject = projects[0]

export function loaderCover(page) {
  return page.locator('.loader-cover')
}

export function heading(page) {
  return page.getByRole('heading', { level: 1 })
}

export async function skipLoader(page) {
  const cover = loaderCover(page)
  await cover.waitFor({ state: 'attached' })
  await expect(async () => {
    await page.keyboard.press('Shift')
    await expect(cover).toHaveCount(0, { timeout: 1_000 })
  }).toPass({ timeout: 10_000 })
}

export async function settled(page) {
  await expect(page.locator('[data-build]')).toHaveCount(0)
  await expect(page.locator('.page-body')).toHaveCSS('opacity', '1')
}

export async function open(page, path) {
  await page.goto(path)
  await skipLoader(page)
  await settled(page)
}

export function watchErrors(page) {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

export function frames(page, count) {
  return page.evaluate(
    (n) =>
      new Promise((done) => {
        let left = n
        const tick = () => (--left > 0 ? requestAnimationFrame(tick) : done())
        requestAnimationFrame(tick)
      }),
    count,
  )
}
