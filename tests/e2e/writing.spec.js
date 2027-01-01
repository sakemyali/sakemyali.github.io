import { expect, test } from '@playwright/test'
import { paper, posts } from '../../src/data/index.js'
import { navLink, open } from './site.js'

test.describe('writing', () => {
  test('/writing lists the post and the paper', async ({ page }) => {
    await open(page, '/writing')
    await expect(page.getByRole('link', { name: posts[0].title }).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: paper.title })).toBeVisible()
    await expect(page.getByRole('link', { name: /IGI Global/ })).toHaveAttribute('href', paper.url)
  })

  test('the top bar counts the posts', async ({ page }) => {
    await open(page, '/')
    await expect(navLink(page, 'Writing')).toHaveText(`Writing(${posts.length})`)
  })

  test('the post opens with its figure, headings and tables', async ({ page }) => {
    await open(page, `/writing/${posts[0].slug}`)
    await expect(page.getByRole('heading', { level: 1, name: posts[0].title })).toBeVisible()
    await expect(page.getByRole('img', { name: /arrow/i })).toBeVisible()
    await expect(page.locator('article table')).toHaveCount(posts[0].blocks.filter((b) => b.type === 'table').length)
  })
})
