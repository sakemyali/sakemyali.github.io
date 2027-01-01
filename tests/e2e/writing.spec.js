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

  test('/writing lists the later posts below the first', async ({ page }) => {
    await open(page, '/writing')
    for (const post of posts.slice(1)) await expect(page.getByRole('link', { name: post.title })).toBeVisible()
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

  test('the philosophers post opens with its replay, formula, table and references', async ({ page }) => {
    const post = posts.find((p) => p.slug === 'dining-philosophers')
    await open(page, `/writing/${post.slug}`)
    const table = page.getByRole('img', { name: /Five philosophers/ })
    await expect(table).toHaveCount(1)
    expect((await table.boundingBox()).width).toBeGreaterThan(500)
    await expect(page.getByRole('group', { name: 'Run' }).getByRole('button')).toHaveCount(4)
    await page.getByRole('button', { name: 'Run: Ordered forks, 600 ms' }).click()
    await expect(table).toHaveAccessibleName(/philosopher 5 died at 600 ms/)
    await expect(page.locator('figure').getByText('ring: time since the last meal, full at time_to_die')).toBeVisible()
    await expect(page.getByText(post.blocks.find((b) => b.type === 'formula').text, { exact: true })).toBeVisible()
    await expect(page.locator('article table')).toHaveCount(1)
    await expect(page.locator('article li').filter({ hasText: /^\[\d\]/ })).toHaveCount(5)
  })
  test('a post links to the next one, and only the last post offers an email', async ({ page }) => {
    const offer = page.getByText(/^To hear when it is out/)
    await open(page, `/writing/${posts.at(-1).slug}`)
    await expect(offer).toBeVisible()
    await open(page, `/writing/${posts[0].slug}`)
    await expect(offer).toHaveCount(0)
    await page.getByRole('link', { name: new RegExp(posts[1].title, 'i') }).click()
    await expect(page.getByRole('heading', { level: 1, name: posts[1].title })).toBeVisible()
  })
})
