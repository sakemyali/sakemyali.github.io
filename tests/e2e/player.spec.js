import { expect, test } from '@playwright/test'
import { OPERATIONS, isSorted, selectionSort } from '../pushSwapRules.js'
import { open } from './site.js'

const KEYS = { sa: 'q', sb: 'w', ss: 'e', pa: 'a', pb: 's', ra: 'd', rb: 'f', rr: 'g', rra: 'z', rrb: 'x', rrr: 'c' }
const EVERY_OPERATION = ['pb', 'pb', 'pb', 'sa', 'sb', 'ss', 'ra', 'rb', 'rr', 'rra', 'rrb', 'rrr', 'pa']

function dialog(page) {
  return page.getByRole('dialog', { name: 'push_swap' })
}

function stacksImage(page) {
  return dialog(page).locator('canvas[role="img"]')
}

function counter(page) {
  return dialog(page).locator('output')
}

function readStack(label, name) {
  if (label.includes(`Stack ${name} is empty.`)) return []
  const listed = label.match(new RegExp(`Stack ${name}, top first: ([\\d, ]+)\\.`))
  return listed[1].split(', ').map(Number)
}

async function readStacks(page) {
  const label = await stacksImage(page).getAttribute('aria-label')
  return { a: readStack(label, 'A'), b: readStack(label, 'B') }
}

function movesText(count) {
  return `${count} ${count === 1 ? 'move' : 'moves'}`
}

async function openPlayer(page) {
  await open(page, '/')
  await page.getByRole('button', { name: 'play push_swap' }).focus()
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toBeVisible()
  await expect(stacksImage(page)).toHaveAttribute('aria-label', /^Stack A/)
}

async function pressButton(page, name) {
  await dialog(page).getByRole('button', { name }).focus()
  await page.keyboard.press('Enter')
}

async function expectState(page, stacks, count) {
  await expect.poll(() => readStacks(page)).toEqual(stacks)
  await expect(counter(page)).toContainText(movesText(count))
}

test.describe('push_swap player', () => {
  test('every operation button changes the stacks as push_swap defines and the counter counts', async ({ page }) => {
    await openPlayer(page)
    let stacks = await readStacks(page)
    await expect(counter(page)).toContainText(movesText(0))
    for (const [index, command] of EVERY_OPERATION.entries()) {
      await pressButton(page, new RegExp(`^${command}:`))
      stacks = OPERATIONS[command](stacks)
      await expectState(page, stacks, index + 1)
      await expect(counter(page)).toContainText(`· ${command}`)
    }
  })

  test('playing to sorted by pointer through the operation buttons', async ({ page }) => {
    await open(page, '/')
    await page.getByRole('button', { name: 'play push_swap' }).click()
    await expect(dialog(page)).toBeVisible()
    await expect(stacksImage(page)).toHaveAttribute('aria-label', /^Stack A/)
    let stacks = await readStacks(page)
    const solution = selectionSort(stacks)
    for (const [index, command] of solution.entries()) {
      await dialog(page).getByRole('button', { name: new RegExp(`^${command}:`) }).click()
      stacks = OPERATIONS[command](stacks)
      await expectState(page, stacks, index + 1)
    }
    expect(isSorted(stacks)).toBe(true)
    await expect(counter(page)).toContainText('sorted')
    await expect(dialog(page).locator('figcaption')).toContainText(`Sorted in ${movesText(solution.length)}`)
  })

  test('every operation key changes the stacks as push_swap defines', async ({ page }) => {
    await openPlayer(page)
    let stacks = await readStacks(page)
    for (const [index, command] of EVERY_OPERATION.entries()) {
      await page.keyboard.press(KEYS[command])
      stacks = OPERATIONS[command](stacks)
      await expectState(page, stacks, index + 1)
    }
  })

  test('undo restores the previous stacks and count, by key and by button', async ({ page }) => {
    await openPlayer(page)
    const start = await readStacks(page)
    const afterPush = OPERATIONS.pb(start)
    await page.keyboard.press(KEYS.pb)
    await page.keyboard.press(KEYS.ra)
    await expectState(page, OPERATIONS.ra(afterPush), 2)
    await page.keyboard.press('u')
    await expectState(page, afterPush, 1)
    await pressButton(page, 'Undo')
    await expectState(page, start, 0)
    await expect(dialog(page).getByRole('button', { name: 'Undo' })).toBeDisabled()
  })

  test('sorting it shows the move count beside the solver', async ({ page }) => {
    await openPlayer(page)
    const start = await readStacks(page)
    const solution = selectionSort(start)
    const solver = await dialog(page).getByText(/^solver: \d+ moves? for this shuffle$/).textContent()
    const solverCount = parseInt(solver.replace('solver: ', ''), 10)
    for (const command of solution) await page.keyboard.press(KEYS[command])
    const finished = await readStacks(page)
    expect(isSorted(finished)).toBe(true)
    await expect(counter(page)).toContainText(`${movesText(solution.length)} · pa · sorted`)
    await expect(dialog(page).locator('figcaption')).toContainText(`Sorted in ${movesText(solution.length)}`)
    await expect(dialog(page).locator('figcaption')).toContainText(String(solverCount))
  })

  test('Show me plays the solver to sorted and compares it with the try before it', async ({ page }) => {
    await openPlayer(page)
    await page.keyboard.press(KEYS.pb)
    await page.keyboard.press('m')
    await expect(dialog(page).getByRole('button', { name: 'Stop' })).toBeVisible()
    await expect(dialog(page).getByRole('button', { name: 'Show me' })).toBeVisible({ timeout: 20_000 })
    expect(isSorted(await readStacks(page))).toBe(true)
    await expect(dialog(page).locator('figcaption')).toContainText(`Your try before it: ${movesText(1)}.`)
  })

  test('a size choice deals that many values', async ({ page }) => {
    await openPlayer(page)
    for (const size of [5, 12]) {
      await pressButton(page, `${size} values`)
      await expect(dialog(page).getByRole('button', { name: `${size} values` })).toHaveAttribute('aria-pressed', 'true')
      await expect.poll(async () => (await readStacks(page)).a.length).toBe(size)
      await expect(counter(page)).toContainText(movesText(0))
    }
  })
})
