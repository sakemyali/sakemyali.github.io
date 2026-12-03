import { expect, test } from '@playwright/test'
import { firstProject, open, projectBySlug } from './site.js'

const OPTIONS = projectBySlug('options-pricing')
const FIRST_ROW = firstProject
const HOVER_ROW = projectBySlug('fyp')
const FOCUS_ROW = projectBySlug('ichack26')

function workRow(page, project) {
  return page.locator('#work li').filter({ has: page.locator(`a[href="/project/${project.slug}"]`) }).first()
}

function proofs(page, project) {
  return workRow(page, project).locator('div:has(> ul)')
}

function proofsHeight(page, project) {
  return proofs(page, project).evaluate((element) => element.getBoundingClientRect().height)
}

async function expectProofsOpen(page, project) {
  await expect(proofs(page, project)).not.toHaveAttribute('inert')
  await expect(proofs(page, project)).toHaveCSS('opacity', '1')
  await expect.poll(() => proofsHeight(page, project)).toBeGreaterThan(0)
  await expect(proofs(page, project)).toContainText(project.proofs[0].claim)
}

async function expectProofsClosed(page, project) {
  await expect(proofs(page, project)).toHaveAttribute('inert')
  await expect.poll(() => proofsHeight(page, project)).toBe(0)
}

function firstCodeBlock(project) {
  return project.sections.flatMap((section) => section.blocks).find((block) => block.type === 'code')
}

function chainEntry(page, number) {
  return page.getByRole('button', { name: new RegExp(`Entry ${number},`) })
}

function terminalInput(page) {
  return page.getByRole('textbox', { name: 'Japonette command' })
}

function terminalLog(page) {
  return page.getByRole('log', { name: 'Japonette command output' })
}

async function runCommand(page, command) {
  await terminalInput(page).fill(command)
  await terminalInput(page).press('Enter')
  await expect(terminalLog(page)).toContainText(`$ ${command}`)
  await expect(terminalInput(page)).toHaveValue('')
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
  test('editing a hash-chain entry breaks the entries after it, and undo heals them', async ({ page }) => {
    await open(page, '/project/fyp')
    await chainEntry(page, 2).click()
    await expect(chainEntry(page, 2)).toHaveAttribute('aria-pressed', 'true')
    await expect(chainEntry(page, 2)).toHaveAccessibleName(/edited/)
    await expect(chainEntry(page, 3)).toHaveAccessibleName(/check fails/)
    await expect(chainEntry(page, 1)).toHaveAccessibleName(/check passes/)
    await chainEntry(page, 2).click()
    await expect(chainEntry(page, 2)).toHaveAttribute('aria-pressed', 'false')
    await expect(chainEntry(page, 3)).toHaveAccessibleName(/check passes/)
  })

  test('the terminal answers typed commands', async ({ page }) => {
    await open(page, '/project/japonette')
    await runCommand(page, 'login')
    await expect(terminalLog(page)).toContainText('Sample login: fictional-pixel')
    await runCommand(page, 'campus list')
    await expect(terminalLog(page)).toContainText('Sample Campus')
  })

  test('play push_swap opens the player, Solve makes moves and Stop halts', async ({ page }) => {
    await open(page, '/')
    await page.getByRole('button', { name: 'play push_swap' }).click()
    const dialog = page.getByRole('dialog', { name: 'push_swap' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Solve' }).click()
    await expect(dialog.getByRole('button', { name: 'Stop' })).toBeVisible()
    await expect.poll(() => movesMade(dialog)).toBeGreaterThan(0)
    await dialog.getByRole('button', { name: 'Stop' }).click()
    await expect(dialog.getByRole('button', { name: 'Solve' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(dialog).toBeHidden()
  })
})
