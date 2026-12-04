import { afterEach, describe, expect, test } from 'vitest'
import { cancelPress } from '../../src/lab/engine/press.js'
import { hasSelection, holdsPoint, isOnText } from '../../src/lab/engine/text.js'

const TEXT_NODE = 3
const GLYPH = 10

function fakeText(length) {
  return { nodeType: TEXT_NODE, length }
}

function glyphRect(index) {
  return { left: index * GLYPH, right: (index + 1) * GLYPH, top: 0, bottom: 16, width: GLYPH, height: 16 }
}

function fakeDocument(caret, rectFor = glyphRect) {
  return {
    caretPositionFromPoint: () => caret,
    createRange: () => {
      const range = { start: 0 }
      range.setStart = (node, index) => (range.start = index)
      range.setEnd = () => {}
      range.getBoundingClientRect = () => rectFor(range.start)
      return range
    },
  }
}

const saved = { document: globalThis.document, Node: globalThis.Node }

function useDocument(document) {
  globalThis.document = document
  globalThis.Node = { TEXT_NODE }
}

afterEach(() => {
  globalThis.document = saved.document
  globalThis.Node = saved.Node
})

describe('holdsPoint', () => {
  test('is true inside the rect and on its edges', () => {
    expect(holdsPoint(glyphRect(0), 5, 8)).toBe(true)
    expect(holdsPoint(glyphRect(0), 10, 16)).toBe(true)
  })

  test('is false outside the rect, for an empty rect and for no rect', () => {
    expect(holdsPoint(glyphRect(0), 11, 8)).toBe(false)
    expect(holdsPoint(glyphRect(0), 5, 17)).toBe(false)
    expect(holdsPoint({ left: 0, right: 0, top: 0, bottom: 16, width: 0, height: 16 }, 0, 8)).toBe(false)
    expect(holdsPoint(null, 0, 0)).toBe(false)
  })
})

describe('isOnText', () => {
  test('a point on the glyph before the caret is on text', () => {
    useDocument(fakeDocument({ offsetNode: fakeText(5), offset: 3 }))
    expect(isOnText(25, 8)).toBe(true)
  })

  test('a point on the glyph after the caret is on text', () => {
    useDocument(fakeDocument({ offsetNode: fakeText(5), offset: 2 }))
    expect(isOnText(25, 8)).toBe(true)
  })

  test('a point past the end of a line is not on text', () => {
    useDocument(fakeDocument({ offsetNode: fakeText(5), offset: 5 }))
    expect(isOnText(200, 8)).toBe(false)
  })

  test('a point below the glyphs is not on text', () => {
    useDocument(fakeDocument({ offsetNode: fakeText(5), offset: 2 }))
    expect(isOnText(25, 30)).toBe(false)
  })

  test('a caret in an element or no caret is not on text', () => {
    useDocument(fakeDocument({ offsetNode: { nodeType: 1 }, offset: 0 }))
    expect(isOnText(5, 8)).toBe(false)
    useDocument(fakeDocument(null))
    expect(isOnText(5, 8)).toBe(false)
  })
})

describe('hasSelection', () => {
  test('follows whether the selection is collapsed', () => {
    useDocument({ getSelection: () => ({ isCollapsed: false }) })
    expect(hasSelection()).toBe(true)
    useDocument({ getSelection: () => ({ isCollapsed: true }) })
    expect(hasSelection()).toBe(false)
  })
})

describe('cancelPress', () => {
  test('drops a running press and says so', () => {
    const engine = { press: { x: 1, y: 2 } }
    expect(cancelPress(engine)).toBe(true)
    expect(engine.press).toBeNull()
  })

  test('does nothing without a press', () => {
    expect(cancelPress({ press: null })).toBe(false)
  })
})
