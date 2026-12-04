import { expect, test } from '@playwright/test'
import { OPERATIONS, isSorted, selectionSort } from '../pushSwapRules.js'
import { open } from './site.js'

const KEYS = { sa: 'q', sb: 'w', ss: 'e', pa: 'a', pb: 's', ra: 'd', rb: 'f', rr: 'g', rra: 'z', rrb: 'x', rrr: 'c' }
const EVERY_OPERATION = ['pb', 'pb', 'pb', 'sa', 'sb', 'ss', 'ra', 'rb', 'rr', 'rra', 'rrb', 'rrr', 'pa']
const STACK_SHARE = 5 / 13

function figure(page) {
  return page.getByRole('figure', { name: 'push_swap puzzle' })
}

function stacksImage(page) {
  return figure(page).locator('canvas[role="img"]')
}

function counter(page) {
  return figure(page).locator('output')
}

function shown(page, text) {
  return figure(page).locator('p:not([role="status"])', { hasText: text })
}

function log(page) {
  return figure(page).getByRole('list', { name: 'Your moves' })
}

function operation(page, command) {
  return figure(page).getByRole('button', { name: new RegExp(`^${command}:`) })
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

async function playerReady(page) {
  const dialog = page.getByRole('dialog', { name: 'push_swap' })
  await expect(dialog.locator('[data-window-part="content"]')).toHaveJSProperty('inert', false)
  await expect(stacksImage(page)).toHaveAttribute('aria-label', /^Stack A/)
}

async function openPlayer(page) {
  await open(page, '/')
  await page.getByRole('button', { name: 'play push_swap' }).focus()
  await page.keyboard.press('Enter')
  await playerReady(page)
}

async function pressButton(page, name) {
  await figure(page).getByRole('button', { name }).focus()
  await page.keyboard.press('Enter')
}

async function expectState(page, stacks, count) {
  await expect.poll(() => readStacks(page)).toEqual(stacks)
  await expect(counter(page)).toHaveText(movesText(count))
}

async function targetReady(page) {
  await expect(figure(page).getByRole('button', { name: 'Show me' })).toBeEnabled()
}

async function targetCount(page) {
  await targetReady(page)
  const text = await figure(page).locator('dd').nth(1).textContent()
  return parseInt(text, 10)
}

function topsUntilTarget(node) {
  return new Promise((resolve) => {
    const group = node.querySelector('[role="group"][aria-label="Moves"]')
    const fewest = () => node.querySelectorAll('dd')[1].textContent
    const seen = { tops: new Set(), waited: false }
    const tick = () => {
      seen.tops.add(Math.round(group.getBoundingClientRect().top))
      seen.waited ||= fewest() === '…'
      if (seen.waited && /\d/.test(fewest())) return resolve({ tops: [...seen.tops], waited: seen.waited })
      requestAnimationFrame(tick)
    }
    node.querySelector('button[aria-label="New shuffle"]').click()
    tick()
  })
}

function firstFinishFrame(node) {
  return new Promise((resolve) => {
    const tick = () => {
      const term = node.querySelector('dt').textContent
      const sorted = [...node.querySelectorAll('p:not([role="status"])')].some((line) => line.textContent.startsWith('Sorted'))
      if (term === 'You' || sorted) return resolve({ settled: node.querySelector('canvas[role="img"]').dataset.settled, term, sorted })
      requestAnimationFrame(tick)
    }
    tick()
  })
}

async function clickTop(page, side) {
  const box = await stacksImage(page).boundingBox()
  const left = side === 'a' ? box.x : box.x + box.width * (1 - STACK_SHARE)
  await page.mouse.click(left + 40, box.y + 6)
}

async function expectFinished(page, count) {
  await expect(shown(page, `Sorted in ${movesText(count)}`)).toBeVisible()
  await expect(figure(page).getByRole('button', { name: /^(Show the shortest|Watch the solver)$/ })).toBeVisible()
  await expect(figure(page).getByRole('button', { name: 'Try a new shuffle' })).toBeVisible()
  await expect(figure(page).getByRole('term').filter({ hasText: 'You' })).toBeVisible()
  await expect(figure(page).getByText('Out of place')).toBeVisible()
  await expect(figure(page).locator('dd').nth(2)).toHaveText(/^0 of \d+$/)
}

test.describe('push_swap player', () => {
  test('the goal is one plain sentence at the top', async ({ page }) => {
    await openPlayer(page)
    await expect(figure(page).locator('figcaption')).toHaveText('Put stack A in order, smallest on top, with B empty, in as few moves as you can.')
  })

  test('every operation button changes the stacks as push_swap defines, counts, and logs a chip', async ({ page }) => {
    await openPlayer(page)
    let stacks = await readStacks(page)
    await expect(counter(page)).toHaveText(movesText(0))
    for (const [index, command] of EVERY_OPERATION.entries()) {
      await pressButton(page, new RegExp(`^${command}:`))
      stacks = OPERATIONS[command](stacks)
      await expectState(page, stacks, index + 1)
      await expect(log(page).getByRole('listitem').last()).toHaveText(command)
    }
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

  test('a whole game by pointer: top bars push across, buttons rotate, and the finish compares with the solver', async ({ page }) => {
    await open(page, '/')
    await page.getByRole('button', { name: 'play push_swap' }).click()
    await playerReady(page)
    let stacks = await readStacks(page)
    const solution = selectionSort(stacks)
    for (const [index, command] of solution.entries()) {
      if (command === 'pb') await clickTop(page, 'a')
      else if (command === 'pa') await clickTop(page, 'b')
      else await operation(page, command).click()
      stacks = OPERATIONS[command](stacks)
      await expectState(page, stacks, index + 1)
    }
    expect(isSorted(stacks)).toBe(true)
    await expectFinished(page, solution.length)
    await expect(stacksImage(page)).toHaveAttribute('data-settled', 'true')
  })

  test('a whole game by keyboard ends in the finish against the fewest moves, then shows the shortest answer', async ({ page }) => {
    await openPlayer(page)
    const solution = selectionSort(await readStacks(page))
    const fewest = await targetCount(page)
    expect(fewest).toBeLessThanOrEqual(solution.length)
    for (const command of solution) await page.keyboard.press(KEYS[command])
    expect(isSorted(await readStacks(page))).toBe(true)
    await expectFinished(page, solution.length)
    await expect(shown(page, 'Sorted in')).toContainText(solution.length === fewest ? 'the fewest possible' : `The fewest for this shuffle is ${fewest}.`)
    await expect(figure(page).getByRole('button', { name: 'Show me' })).toHaveCount(0)
    await figure(page).getByRole('button', { name: 'Show the shortest' }).focus()
    await page.keyboard.press('Enter')
    await expect(figure(page).getByRole('button', { name: 'Pause' })).toBeVisible()
  })

  test('quick keys queue: every move is drawn in turn, none is dropped', async ({ page }) => {
    await openPlayer(page)
    await expect(stacksImage(page)).toHaveAttribute('data-settled', 'true')
    const started = Date.now()
    await page.keyboard.type('ssdqza', { delay: 10 })
    await expect(stacksImage(page)).toHaveAttribute('data-settled', 'false')
    await expect(counter(page)).toHaveText(movesText(6))
    await expect(stacksImage(page)).toHaveAttribute('data-settled', 'true', { timeout: 3000 })
    expect(Date.now() - started).toBeGreaterThan(6 * 80)
    await expect(log(page).getByRole('listitem')).toHaveText(['pb', 'pb', 'ra', 'sa', 'rra', 'pa'])
  })

  test('hovering or focusing a move names what it will do', async ({ page }) => {
    await openPlayer(page)
    await operation(page, 'ra').hover()
    await expect(shown(page, 'ra: rotate A, the top goes to the bottom')).toBeVisible()
    await operation(page, 'rra').focus()
    await expect(shown(page, 'rra: reverse rotate A, the bottom comes to the top')).toBeVisible()
  })

  test('a preview left by focus clears once the visitor plays by key', async ({ page }) => {
    await openPlayer(page)
    await operation(page, 'rra').focus()
    await expect(shown(page, 'rra: reverse rotate A')).toBeVisible()
    await page.keyboard.press(KEYS.ra)
    await expect(shown(page, 'ra: rotate A, the top goes to the bottom')).toBeVisible()
  })

  test('at 12 values the target is the solver, which says it is built for long lists', async ({ page }) => {
    await openPlayer(page)
    await pressButton(page, '12 values')
    await expect(figure(page).getByRole('term').filter({ hasText: 'Solver' })).toBeVisible()
    await page.keyboard.press('m')
    await expect(figure(page).locator('p[role="status"]')).toContainText('built for long lists')
  })

  test('at 390 wide the finish has its room from the start, so the stacks do not move', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openPlayer(page)
    await pressButton(page, '5 values')
    const stacks = figure(page).getByRole('group', { name: 'Moves' })
    const before = (await stacks.boundingBox()).y
    const solution = selectionSort(await readStacks(page))
    for (const command of solution) await page.keyboard.press(KEYS[command])
    await expectFinished(page, solution.length)
    expect((await stacks.boundingBox()).y).toBe(before)
  })

  test('a move that would change nothing is disabled, by pointer and by key, and is not counted', async ({ page }) => {
    await openPlayer(page)
    for (const command of ['pa', 'sb', 'rb', 'rrb']) await expect(operation(page, command)).toBeDisabled()
    await page.keyboard.press(KEYS.pa)
    await page.keyboard.press(KEYS.rrb)
    await expect(counter(page)).toHaveText(movesText(0))
    await expect(log(page).getByRole('listitem')).toHaveCount(0)
    await page.keyboard.press(KEYS.pb)
    await expect(counter(page)).toHaveText(movesText(1))
    await expect(operation(page, 'pa')).toBeEnabled()
    await expect(operation(page, 'sb')).toBeDisabled()
  })

  test('when Show me starts while a move has focus, focus moves to the playback control', async ({ page }) => {
    await openPlayer(page)
    await targetReady(page)
    await operation(page, 'ra').focus()
    await page.keyboard.press('m')
    await expect(figure(page).getByRole('button', { name: 'Pause' })).toBeFocused()
    await page.keyboard.press(' ')
    await figure(page).getByRole('button', { name: 'Stop' }).click()
    await operation(page, 'sa').focus()
    await page.keyboard.press('.')
    await expect(figure(page).getByRole('button', { name: 'Play' })).toBeFocused()
  })

  test('pressing Stop on the solver gives focus to Show me', async ({ page }) => {
    await openPlayer(page)
    await targetReady(page)
    await page.keyboard.press(KEYS.pb)
    await figure(page).getByRole('button', { name: 'Show me' }).click()
    await figure(page).getByRole('button', { name: 'Stop' }).focus()
    await page.keyboard.press('Enter')
    await expect(figure(page).getByRole('button', { name: 'Show me' })).toBeFocused()
    await page.keyboard.press('m')
    await figure(page).getByRole('button', { name: 'Stop' }).click()
    await expect(figure(page).getByRole('button', { name: 'Show me' })).toBeFocused()
  })

  test('the finish waits for the last bar to come to rest', async ({ page }) => {
    await openPlayer(page)
    const solution = selectionSort(await readStacks(page))
    for (const command of solution.slice(0, -1)) await page.keyboard.press(KEYS[command])
    await expect(stacksImage(page)).toHaveAttribute('data-settled', 'true')
    const seen = figure(page).evaluate(firstFinishFrame)
    await page.keyboard.press(KEYS[solution.at(-1)])
    expect(await seen).toEqual({ settled: 'true', term: 'You', sorted: true })
  })

  test('undo restores the previous stacks, count and log, by key and by button', async ({ page }) => {
    await openPlayer(page)
    const start = await readStacks(page)
    const afterPush = OPERATIONS.pb(start)
    await page.keyboard.press(KEYS.pb)
    await page.keyboard.press(KEYS.ra)
    await expectState(page, OPERATIONS.ra(afterPush), 2)
    await page.keyboard.press('u')
    await expectState(page, afterPush, 1)
    await expect(log(page).getByRole('listitem')).toHaveText(['pb'])
    await pressButton(page, 'Undo')
    await expectState(page, start, 0)
    await expect(figure(page).getByRole('button', { name: 'Undo' })).toBeDisabled()
  })

  test('Show me can be paused, stepped and stopped, with the solver moves in the log', async ({ page }) => {
    await openPlayer(page)
    await targetReady(page)
    await page.keyboard.press(KEYS.pb)
    await page.keyboard.press('m')
    await expect(figure(page).getByRole('button', { name: 'Pause' })).toBeVisible()
    await expect(operation(page, 'sa')).toBeDisabled()
    await figure(page).getByRole('button', { name: 'Pause' }).click()
    await expect(figure(page).getByRole('button', { name: 'Play' })).toBeVisible()
    await figure(page).locator('figcaption').click()
    await page.keyboard.press(' ')
    await expect(figure(page).getByRole('button', { name: 'Pause' })).toBeVisible()
    await page.keyboard.press(' ')
    await expect(figure(page).getByRole('button', { name: 'Play' })).toBeVisible()
    const solverLog = figure(page).getByRole('list', { name: "Solver's moves" })
    const before = await solverLog.getByRole('listitem').count()
    await expect.poll(() => solverLog.getByRole('listitem').count()).toBe(before)
    await figure(page).getByRole('button', { name: 'Step' }).click()
    await expect(solverLog.getByRole('listitem')).toHaveCount(before + 1)
    await page.keyboard.press('.')
    await expect(solverLog.getByRole('listitem')).toHaveCount(before + 2)
    await expect(counter(page)).toHaveText(movesText(before + 2))
    await figure(page).getByRole('button', { name: 'Stop' }).click()
    await expect(figure(page).getByRole('button', { name: 'Show me' })).toBeVisible()
    await expect(counter(page)).toHaveText(movesText(1))
    await expect(log(page).getByRole('listitem')).toHaveText(['pb'])
  })

  test('Show me plays the shortest answer to sorted and compares it with the try before it', async ({ page }) => {
    await openPlayer(page)
    await targetReady(page)
    await page.keyboard.press(KEYS.pb)
    await page.keyboard.press('m')
    await expect(figure(page).getByRole('button', { name: 'Watch again' })).toBeVisible({ timeout: 20_000 })
    expect(isSorted(await readStacks(page))).toBe(true)
    await expect(shown(page, 'The shortest answer')).toBeVisible()
    await expect(shown(page, `Your try before it: ${movesText(1)}.`)).toBeVisible()
    await figure(page).getByRole('button', { name: 'Back to my game' }).click()
    await expect(counter(page)).toHaveText(movesText(1))
  })

  test('a size choice deals that many values', async ({ page }) => {
    await openPlayer(page)
    for (const size of [5, 12]) {
      await pressButton(page, `${size} values`)
      await expect(figure(page).getByRole('button', { name: `${size} values` })).toHaveAttribute('aria-pressed', 'true')
      await expect.poll(async () => (await readStacks(page)).a.length).toBe(size)
      await expect(counter(page)).toHaveText(movesText(0))
    }
  })

  test('at 390 wide every control is reachable without sideways scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openPlayer(page)
    for (const size of [5, 12]) {
      await pressButton(page, `${size} values`)
      const buttons = figure(page).getByRole('button')
      for (const button of await buttons.all()) {
        await button.scrollIntoViewIfNeeded()
        const box = await button.boundingBox()
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(390)
      }
      expect(await figure(page).evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
    }
  })
})

for (const width of [390, 430]) {
  test.describe(`push_swap player on a ${width} wide phone`, () => {
    test.use({ viewport: { width, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })

    test(`at ${width} wide nothing moves when the fewest count arrives, even with a slow processor`, async ({ page }) => {
      await open(page, '/')
      await page.getByRole('button', { name: 'play push_swap' }).tap()
      await playerReady(page)
      await targetReady(page)
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 })
      for (let round = 0; round < 2; round += 1) {
        const seen = await figure(page).evaluate(topsUntilTarget)
        expect(seen.waited).toBe(true)
        expect(seen.tops).toHaveLength(1)
      }
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    })
  })
}
