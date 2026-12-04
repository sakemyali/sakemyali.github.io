import { expect, test } from 'vitest'
import { lockScroll } from '../../src/ui/window/scrollLock.js'

const ORIGINAL = { overflow: 'scroll', scrollbarGutter: 'stable both-edges' }
const LOCKED = { overflow: 'hidden', scrollbarGutter: 'stable' }

test.each([0, 1])('only the last window restores the scroll styles when window %i closes first', (first) => {
  const style = { ...ORIGINAL }
  const release = [lockScroll(style), lockScroll(style)]
  expect(style).toEqual(LOCKED)
  release[first]()
  release[first]()
  expect(style).toEqual(LOCKED)
  release[1 - first]()
  expect(style).toEqual(ORIGINAL)
})

test('a later window preserves a fresh set of root styles', () => {
  const style = { ...ORIGINAL }
  const release = lockScroll(style)
  release()
  style.overflow = ''
  style.scrollbarGutter = ''
  const close = lockScroll(style)
  release()
  expect(style).toEqual(LOCKED)
  close()
  expect(style).toEqual({ overflow: '', scrollbarGutter: '' })
})
