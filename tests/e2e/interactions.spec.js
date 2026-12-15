import { expect, test } from '@playwright/test'
import { expectProofsClosed, expectProofsOpen, firstProject, open, projectBySlug, workRow } from './site.js'

const OPTIONS = projectBySlug('options-pricing')
const FIRST_ROW = firstProject
const HOVER_ROW = projectBySlug('fract-ol')
const FOCUS_ROW = projectBySlug('minishell')

function firstCodeBlock(project) {
  return project.sections.flatMap((section) => section.blocks).find((block) => block.type === 'code')
}

function fractalPicture(page) {
  return page.getByRole('img', { name: /drawn by escape time at \d+ iterations/ })
}

function magnification(page) {
  return page.getByRole('status', { name: 'Zoom' })
}

function canvasPixels(page) {
  return fractalPicture(page).evaluate((canvas) => canvas.toDataURL())
}

function japonetteResult(page) {
  return page.getByRole('status', { name: 'Result' })
}

async function runCommand(page, command) {
  const preset = page.getByRole('button', { name: `Command: ${command}`, exact: true })
  await preset.click()
  await expect(preset).toHaveAttribute('aria-pressed', 'true')
}

function movesMade(dialog) {
  return dialog.locator('output').textContent().then((text) => parseInt(text, 10))
}

test.describe('work rows', () => {
  test('hovering a row opens its proofs and closes the open one', async ({ page }) => {
    await open(page, '/')
    await expectProofsOpen(page, FIRST_ROW)
    await expectProofsClosed(page, HOVER_ROW)
    await workRow(page, HOVER_ROW).hover()
    await expectProofsOpen(page, HOVER_ROW)
    await expectProofsClosed(page, FIRST_ROW)
  })

  test('focusing a row link opens its proofs', async ({ page }) => {
    await open(page, '/')
    await expectProofsClosed(page, FOCUS_ROW)
    await page.locator(`#work a[href="/project/${FOCUS_ROW.slug}"]`).first().focus()
    await expectProofsOpen(page, FOCUS_ROW)
    await expectProofsClosed(page, FIRST_ROW)
  })
})

test.describe('project page', () => {
  test('a Contents link jumps to its section and marks it current', async ({ page }) => {
    await open(page, `/project/${OPTIONS.slug}`)
    const target = OPTIONS.sections[2]
    const contents = page.getByRole('navigation', { name: 'On this page' })
    const link = contents.getByRole('link', { name: new RegExp(target.title) })
    await link.click()
    await expect(page).toHaveURL(`/project/${OPTIONS.slug}#${target.id}`)
    await expect(page.locator(`#${target.id}`)).toBeInViewport()
    await expect(link).toHaveAttribute('aria-current', 'location')
  })

  test('the code Copy button copies the listing', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const code = firstCodeBlock(OPTIONS)
    await open(page, `/project/${OPTIONS.slug}`)
    const listing = page.locator('figure').filter({ hasText: code.file })
    await listing.getByRole('button', { name: 'Copy' }).click()
    await expect(listing.getByRole('button', { name: 'Copied' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code.lines.join('\n'))
  })
})

test.describe('figures', () => {
  test('a click on the fractal zooms in, redraws and adds 10 iterations, and Zoom out takes them back', async ({ page }) => {
    await open(page, '/project/fract-ol')
    await fractalPicture(page).scrollIntoViewIfNeeded()
    await expect(fractalPicture(page)).toHaveAccessibleName(/at 42 iterations/)
    await expect(magnification(page)).toHaveText('1.00x')
    const before = await canvasPixels(page)
    await fractalPicture(page).click()
    await expect(fractalPicture(page)).toHaveAccessibleName(/at 52 iterations/)
    await expect(magnification(page)).toHaveText('1.42x')
    await expect.poll(() => canvasPixels(page)).not.toBe(before)
    await page.getByRole('button', { name: 'Zoom out' }).click()
    await expect(fractalPicture(page)).toHaveAccessibleName(/at 42 iterations/)
    await expect(magnification(page)).toHaveText('1.00x')
  })

  test('a plain wheel over the fractal scrolls the page, and Control with the wheel zooms', async ({ page }) => {
    await open(page, '/project/fract-ol')
    await fractalPicture(page).scrollIntoViewIfNeeded()
    const box = await fractalPicture(page).boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    const top = await page.evaluate(() => window.scrollY)
    await page.mouse.wheel(0, 100)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(top)
    await expect(fractalPicture(page)).toHaveAccessibleName(/at 42 iterations/)
    const moved = await fractalPicture(page).boundingBox()
    await page.mouse.move(moved.x + moved.width / 2, moved.y + moved.height / 2)
    await page.keyboard.down('Control')
    await page.mouse.wheel(0, -100)
    await page.keyboard.up('Control')
    await expect(fractalPicture(page)).toHaveAccessibleName(/at 52 iterations/)
  })

  test('arrow keys on the focused fractal pan the view', async ({ page }) => {
    await open(page, '/project/fract-ol')
    await fractalPicture(page).focus()
    const centre = page.getByText(/^centre /)
    const before = await centre.textContent()
    await page.keyboard.press('ArrowRight')
    await expect(centre).not.toHaveText(before)
    await expect(magnification(page)).toHaveText('1.00x')
  })

  test('the japonette presets drive the cluster picture', async ({ page }) => {
    await open(page, '/project/japonette')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await runCommand(page, 'login')
    await expect(japonetteResult(page)).toHaveText('✓ logged in as mosakura')
    await runCommand(page, 'campus')
    await expect(japonetteResult(page)).toContainText('3 clusters')
    await expect(page.getByRole('img', { name: /Three clusters of the sample campus/ })).toBeVisible()
  })

  test('play push_swap opens the player, Show me makes moves and Stop halts', async ({ page }) => {
    await open(page, '/')
    await page.getByRole('button', { name: 'play push_swap' }).click()
    const dialog = page.getByRole('dialog', { name: 'push_swap' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Show me' }).click()
    await expect(dialog.getByRole('button', { name: 'Stop' })).toBeVisible()
    await expect.poll(() => movesMade(dialog)).toBeGreaterThan(0)
    await dialog.getByRole('button', { name: 'Stop' }).click()
    await expect(dialog.getByRole('button', { name: 'Show me' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(dialog).toBeHidden()
  })
})
