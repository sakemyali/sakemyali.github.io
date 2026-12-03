import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { MISSING, ROUTES, heading, open, watchErrors } from './site.js'

const BLOCKING = ['serious', 'critical']

const KNOWN_AXE = {
  '/project/fyp':
    'hash-chain entry buttons show text that is not in their aria-label, ' +
    'label-content-name-mismatch in src/figures/HashChain.jsx',
}

function axeTitle(path) {
  const title = `${path} has no serious or critical axe violation`
  const known = KNOWN_AXE[path]
  return known ? `${title} (expected failure: ${known})` : title
}

function axeTest(path) {
  return KNOWN_AXE[path] ? test.fail : test
}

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

  test('an unknown path shows the 404 page', async ({ page }) => {
    await open(page, '/this/path/is/not/real')
    await expect(heading(page)).toHaveText(MISSING)
    await expect(page.getByText('Error 404')).toBeVisible()
  })
})

test.describe('accessibility', () => {
  for (const route of ROUTES) {
    axeTest(route.path)(axeTitle(route.path), async ({ page }) => {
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
