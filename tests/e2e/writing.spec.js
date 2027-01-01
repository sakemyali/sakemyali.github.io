import { expect, test } from '@playwright/test'
import { paper, posts } from '../../src/data/index.js'
import { litIn, mostLitOverFrames } from './grid.js'
import { navLink, open } from './site.js'

test.describe('writing', () => {
  test('/writing lists the post and the paper', async ({ page }) => {
    await open(page, '/writing')
    await expect(page.getByRole('link', { name: posts[0].title }).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: paper.title })).toBeVisible()
    await expect(page.getByRole('link', { name: /IGI Global/ })).toHaveAttribute('href', paper.url)
  })

  test('/writing puts the newest post first, and the older ones below it', async ({ page }) => {
    await open(page, '/writing')
    const tops = []
    for (const post of [...posts].reverse()) {
      const link = page.getByRole('link', { name: post.title })
      await expect(link).toBeVisible()
      tops.push((await link.boundingBox()).y)
    }
    expect(tops).toEqual([...tops].sort((a, b) => a - b))
  })

  for (const width of [390, 800, 1024, 1280]) {
    test(`at ${width} px every post is a row of one size with its figure on the left`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await open(page, '/writing')
      const boxes = []
      for (const post of posts) {
        const row = page.locator('li').filter({ has: page.getByRole('heading', { name: post.title }) })
        const box = await row.boundingBox()
        const figure = await row.getByRole('img').boundingBox()
        const title = await row.getByRole('heading').boundingBox()
        expect(figure.x).toBe(box.x)
        if (width >= 768) {
          expect(figure.x + figure.width).toBeLessThan(title.x)
          expect(Math.abs(figure.y - title.y)).toBeLessThan(10)
        }
        boxes.push({ width: box.width, height: box.height, figure: [figure.width, figure.height] })
      }
      expect(boxes[1]).toEqual(boxes[0])
    })
  }

  test('each row has one link, named by its post title, and opens it from anywhere', async ({ page }) => {
    await open(page, '/writing')
    for (const post of posts) {
      await expect(page.getByRole('link', { name: post.title, exact: true })).toHaveAttribute('href', `/writing/${post.slug}`)
    }
    await expect(page.locator('li').filter({ has: page.getByRole('heading', { name: posts[0].title }) }).getByRole('link')).toHaveCount(1)
    await page.getByRole('img', { name: /price estimate/ }).click()
    await expect(page).toHaveURL(`/writing/${posts[0].slug}`)
    await expect(page.getByRole('heading', { level: 1, name: posts[0].title })).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('link', { name: posts[0].title, exact: true })).toBeFocused()
  })

  test('the chapter has a page, reached from its entry, and Back returns to the entry', async ({ page }) => {
    await open(page, '/writing')
    const entry = page.getByRole('link', { name: paper.title })
    await entry.click()
    await expect(page).toHaveURL(`/writing/${paper.slug}`)
    await expect(page.getByRole('heading', { level: 1, name: paper.title })).toBeVisible()
    for (const fact of [paper.authors, paper.book, paper.chapter, paper.pages, paper.publisher, paper.desc]) {
      await expect(page.locator('article').getByText(fact, { exact: true })).toBeVisible()
    }
    await expect(page.getByRole('link', { name: /IGI Global/ })).toHaveAttribute('href', paper.url)
    await page.goBack()
    await expect(entry).toBeFocused()
  })

  test('both articles show their figure at the same place and width', async ({ page }) => {
    const boxes = []
    for (const post of posts) {
      await open(page, `/writing/${post.slug}`)
      const figure = await page.locator('article figure').boundingBox()
      const title = await page.getByRole('heading', { level: 1 }).boundingBox()
      expect(figure.y).toBeGreaterThan(title.y + title.height)
      boxes.push({ x: figure.x, width: figure.width })
    }
    expect(boxes[0].width).toBeGreaterThan(500)
    expect(boxes[1]).toEqual(boxes[0])
  })

  test('the settling figure plays its recorded pricings to the end, and again for each view', async ({ page }) => {
    await open(page, `/writing/${posts[0].slug}`)
    const readout = page.locator('article figure dl')
    await expect(readout).toContainText('1.45 s', { timeout: 15_000 })
    await expect(readout).toContainText('5.48182 ± 0.000824')
    await expect(readout).toContainText('5.48143 ± 0.000027')
    await page.getByRole('button', { name: 'Compare: Adding the network' }).click()
    await expect(readout).not.toContainText('1.45 s')
    await expect(readout).toContainText('1.45 s', { timeout: 15_000 })
    await expect(readout).toContainText('5.48147 ± 0.000058')
    await expect(readout).toContainText('5.48143 ± 0.000056')
  })

  test('the page grid stays dark under a figure while the pointer crosses it', async ({ page }) => {
    for (const path of ['/writing', `/writing/${posts[0].slug}`]) {
      await open(page, path)
      const figure = page.getByRole('img', { name: /price estimate/ })
      await figure.evaluate((canvas) => canvas.scrollIntoView({ block: 'center' }))
      const { x, y, width, height } = await figure.boundingBox()
      await page.mouse.move(x + 20, y + height / 2)
      await page.mouse.move(x + width - 20, y + height / 2, { steps: 20 })
      expect(await mostLitOverFrames(page, litIn(page, [x, y, width, height]), 10)).toBe(0)
    }
  })

  test('the top bar counts the posts', async ({ page }) => {
    await open(page, '/')
    await expect(navLink(page, 'Writing')).toHaveText(`Writing(${posts.length})`)
  })

  test('the post opens with its figure, headings and tables', async ({ page }) => {
    await open(page, `/writing/${posts[0].slug}`)
    await expect(page.getByRole('heading', { level: 1, name: posts[0].title })).toBeVisible()
    await expect(page.getByRole('img', { name: /price estimate/ })).toBeVisible()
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

  for (const width of [390, 800, 1024, 1280]) {
    test(`the writing pages fit a ${width} px screen, figures included`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const path of ['/writing', ...[...posts, paper].map(({ slug }) => `/writing/${slug}`)]) {
        await open(page, path)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        for (const figure of await page.locator('figure, main canvas[role="img"]').all()) {
          const box = await figure.boundingBox()
          expect(box.x).toBeGreaterThanOrEqual(0)
          expect(box.x + box.width).toBeLessThanOrEqual(width)
        }
      }
    })
  }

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
