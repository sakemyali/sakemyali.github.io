import { expect, test, vi } from 'vitest'
import { createTargetSearch } from '../../src/figures/pushSwap/targetSearch.js'

function workers(capacity = 2) {
  const started = []
  const search = createTargetSearch(() => {
    const worker = { postMessage: vi.fn(), terminate: vi.fn() }
    started.push(worker)
    return worker
  }, capacity)
  return { started, search }
}

test('cancelling a round terminates its worker and discards a late reply', () => {
  const { started, search } = workers()
  const found = vi.fn()
  const initial = [2, 1]
  const cancel = search(initial, found)
  const late = started[0].onmessage
  expect(started[0].postMessage).toHaveBeenCalledWith(initial)
  cancel()
  cancel()
  late({ data: ['sa'] })
  expect(started[0].terminate).toHaveBeenCalledTimes(1)
  expect(found).not.toHaveBeenCalled()
  search(initial, found)
  expect(started).toHaveLength(2)
})

test.each(['onerror', 'onmessageerror'])('%s terminates the failed worker and allows a retry', (event) => {
  const { started, search } = workers()
  const found = vi.fn()
  const initial = [2, 1]
  search(initial, found)
  started[0][event]()
  expect(started[0].terminate).toHaveBeenCalledOnce()
  expect(found).not.toHaveBeenCalled()
  search(initial, found)
  started[1].onmessage({ data: ['sa'] })
  expect(found).toHaveBeenCalledWith(['sa'])
  expect(started[1].terminate).toHaveBeenCalledOnce()
})

test('completed results are shared across equivalent shuffles and the oldest is evicted', () => {
  const { started, search } = workers(2)
  const found = vi.fn()
  for (const initial of [[2, 1], [2, 1, 3], [2, 1, 3, 4]]) {
    search(initial, found)
    started.at(-1).onmessage({ data: ['sa'] })
  }
  found.mockClear()
  search([2, 1, 3], found)
  search([2, 1, 3, 4], found)
  expect(found.mock.calls).toEqual([[['sa']], [['sa']]])
  expect(started).toHaveLength(3)
  search([2, 1], found)
  expect(started).toHaveLength(4)
})
