import { describe, expect, test } from 'vitest'
import { simulate } from '../../src/figures/shellPipeline/simulate.js'
import { arrivedShare, bytesInFlight, planScene, placeAt, shellCwd, shellStatus, statusCell } from '../../src/figures/shellPipeline/scene.js'
import { terminalAt } from '../../src/figures/shellPipeline/paint.js'

function scene(line, heredoc = '') {
  return planScene(simulate(line, heredoc), 110, 36, 'hero')
}

describe('shell scene', () => {
  test('one block per child, left to right, each forked from the shell and landing in its slot', () => {
    const plan = scene('cat sample.txt | tr a-z A-Z | rev')
    expect(plan.children).toHaveLength(3)
    const xs = plan.children.map((item) => item.box.x)
    expect([...xs].sort((a, b) => a - b)).toEqual(xs)
    for (const item of plan.children) {
      expect(placeAt(item.move, item.move.start - 1)).toBeNull()
      expect(placeAt(item.move, item.move.arrive)).toEqual({ x: item.box.x, y: item.box.y })
    }
    expect(plan.pipes).toHaveLength(2)
  })

  test('bytes leave in order, one cell a step, and all arrive', () => {
    const { out } = scene('cat sample.txt | rev').children[0]
    expect(out.chars.join('')).toBe('hello pixels\nhello shell\n')
    expect(out.emits.every((emit, index) => index === 0 || emit > out.emits[index - 1])).toBe(true)
    const flying = bytesInFlight(out, out.emits[1])
    expect(flying.map((byte) => byte.char)).toEqual(['h', 'e'])
    expect(flying[0].cell[0]).toBeGreaterThan(flying[1].cell[0])
    expect(arrivedShare(out, out.last)).toBe(1)
  })

  test('a child exits only after its input has all arrived', () => {
    const [writer, reader] = scene('cat sample.txt | wc -l').children
    expect(reader.exit).toBeGreaterThan(writer.out.last)
    expect(reader.out.start).toBeGreaterThanOrEqual(writer.out.last)
  })

  test('a redirected writer sends nothing down its pipe', () => {
    const plan = scene('echo hi > out.txt | wc -c')
    expect(plan.pipes[0].stream).toBeNull()
    expect(plan.files.map((file) => file.name)).toEqual(['out.txt'])
    expect(plan.files[0].fills[0].chars.join('')).toBe('hi\n')
  })

  test('only the last child status reaches the shell, the others fade on the way', () => {
    const plan = scene('cat missing.txt | wc -l')
    const [first, last] = plan.statuses
    expect(first).toMatchObject({ status: 1, reaches: false })
    expect(last).toMatchObject({ status: 0, reaches: true })
    expect(statusCell(first, first.start + 20)).toBeNull()
    const resting = statusCell(last, plan.statusAt).cell
    expect(resting[1]).toBeGreaterThanOrEqual(plan.shell.y)
    expect(resting[1]).toBeLessThan(plan.shell.y + plan.shell.h)
    expect(shellStatus(plan, plan.statusAt - 1)).toBeUndefined()
    expect(shellStatus(plan, plan.statusAt)).toBe(0)
  })

  test('127 and 126 reach the shell when they come last', () => {
    expect(shellStatus(scene('echo hi | nope'), Infinity)).toBe(127)
    expect(shellStatus(scene('./sample.txt'), Infinity)).toBe(126)
  })

  test('a heredoc child fills its buffer before the command children fork', () => {
    const plan = scene('cat << EOF | wc -l', 'one\ntwo\nEOF')
    expect(plan.heredocs).toHaveLength(1)
    expect(plan.children[0].move.start).toBeGreaterThan(plan.heredocs[0].exit)
    expect(plan.files[0].name).toBe('/tmp/.heredoc0')
    expect(plan.reads[0].chars.join('')).toBe('one\ntwo\n')
  })

  test('a lone cd runs inside the shell and moves it, with a redirection too, but cd in a pipeline forks and leaves it', () => {
    for (const line of ['cd /tmp', 'cd /tmp > f']) {
      const alone = scene(line)
      expect(alone.children).toEqual([])
      expect(shellCwd(alone, 0)).toBe('/home/user')
      expect(shellCwd(alone, alone.end)).toBe('/tmp')
    }
    const forked = scene('cd /tmp | wc -c')
    expect(forked.children[0].child.cwd).toBe('/tmp')
    expect(shellCwd(forked, forked.end)).toBe('/home/user')
  })

  test('the terminal text fills in as the bytes arrive', () => {
    const plan = scene('cat letters.txt')
    const [item] = plan.children
    expect(terminalAt(plan, item.out.start)).toBe('')
    expect(terminalAt(plan, item.out.last)).toBe('abc\ndef\n')
  })

  test('a narrow phone grid still fits three children', () => {
    const plan = planScene(simulate('cat sample.txt | tr a-z A-Z | rev'), 35, 36, 'hero')
    const last = plan.children.at(-1).box
    expect(plan.children[0].box.x).toBeGreaterThanOrEqual(0)
    expect(last.x + last.w).toBeLessThanOrEqual(35)
  })
})

test.each([8, 12, 16])('%i commands still fit a phone grid, last child included', (count) => {
  const plan = planScene(simulate(Array(count).fill('cat').join(' | ')), 35, 36, 'hero')
  const last = plan.children.at(-1).box
  expect(plan.children[0].box.x).toBeGreaterThanOrEqual(0)
  expect(last.x + last.w).toBeLessThanOrEqual(35)
})
