import { expect, test } from '@playwright/test'
import { paper } from '../../src/data/index.js'
import { navLink, open } from './site.js'

test.describe('writing', () => {
  test('/writing shows the empty state and the paper', async ({ page }) => {
    await open(page, '/writing')
    await expect(page.getByText('Nothing is published yet.')).toBeVisible()
    await expect(page.getByRole('heading', { name: paper.title })).toBeVisible()
  })

  test('the top bar shows Writing with no count', async ({ page }) => {
    await open(page, '/')
    await expect(navLink(page, 'Writing')).toHaveText('Writing')
  })
})
