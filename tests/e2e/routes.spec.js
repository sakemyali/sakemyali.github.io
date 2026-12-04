import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { MISSING, ROUTES, heading, open, watchErrors } from './site.js'

const BLOCKING = ['serious', 'critical']

function blocking(violations) {
  return violations
    .filter((v) => BLOCKING.includes(v.impact))
    .map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)
}

function sideways(page) {
  return page.evaluate(() => {
    const root = document.documentElement
    return root.scrollWidth - root.clientWidth
  })
}

test.describe('every route', () => {
  for (const route of ROUTES) {
    test(`${route.path} renders its heading with no errors`, async ({ page }) => {
      const errors = watchErrors(page)
      await open(page, route.path)
      await expect(heading(page)).toContainText(route.heading)
      await expect(heading(page)).toBeVisible()
      expect(errors).toEqual([])
    })
  }

  test('/lab shows the 404 page after the loader', async ({ page }) => {
    await open(page, '/lab')
    await expect(heading(page)).toHaveText(MISSING)
    await expect(page.getByText('Error 404')).toBeVisible()
  })

  test('an unknown path shows the 404 page', async ({ page }) => {
    await open(page, '/this/path/is/not/real')
    await expect(heading(page)).toHaveText(MISSING)
    await expect(page.getByText('Error 404')).toBeVisible()
  })
})

test.describe('accessibility', () => {
  for (const route of ROUTES) {
    test(`${route.path} has no serious or critical axe violation`, async ({ page }) => {
      await open(page, route.path)
      const result = await new AxeBuilder({ page }).analyze()
      expect(blocking(result.violations)).toEqual([])
    })
  }
})

test.describe('at 390px wide', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  for (const route of ROUTES) {
    test(`${route.path} does not scroll sideways`, async ({ page }) => {
      await open(page, route.path)
      expect(await sideways(page)).toBeLessThanOrEqual(0)
    })
  }
})
