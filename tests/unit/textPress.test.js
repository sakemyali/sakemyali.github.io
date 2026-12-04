import { afterEach, describe, expect, test, vi } from 'vitest'
import { cancelPress, cancelSelectingPress, releasePress } from '../../src/lab/engine/press.js'
import { holdsPoint, isOnText, sameMark, selectionMark } from '../../src/lab/engine/text.js'

const fire = vi.fn()

vi.mock('../../src/lab/zones.js', () => ({ profileForZone: () => ({ fire }) }))

const TEXT_NODE = 3
const GLYPH = 10

function fakeText(data) {
  return { nodeType: TEXT_NODE, length: data.length, data }
}

function glyphRect(index) {
  return { left: index * GLYPH, right: (index + 1) * GLYPH, top: 0, bottom: 16, width: GLYPH, height: 16 }
}

function fakeDocument(caret, rectFor = glyphRect, selection = null) {
  return {
    querySelector: () => null,
    getSelection: () => selection,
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
  fire.mockClear()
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
    useDocument(fakeDocument({ offsetNode: fakeText('abcde'), offset: 3 }))
    expect(isOnText(25, 8)).toBe(true)
  })

  test('a point on the glyph after the caret is on text', () => {
    useDocument(fakeDocument({ offsetNode: fakeText('abcde'), offset: 2 }))
    expect(isOnText(25, 8)).toBe(true)
  })

  test('a point past the end of a line is not on text', () => {
    useDocument(fakeDocument({ offsetNode: fakeText('abcde'), offset: 5 }))
    expect(isOnText(200, 8)).toBe(false)
  })

  test('a point below the glyphs is not on text', () => {
    useDocument(fakeDocument({ offsetNode: fakeText('abcde'), offset: 2 }))
    expect(isOnText(25, 30)).toBe(false)
  })

  test('a point on a preserved space is not on text', () => {
    useDocument(fakeDocument({ offsetNode: fakeText(' '), offset: 0 }))
    expect(isOnText(5, 8)).toBe(false)
    useDocument(fakeDocument({ offsetNode: fakeText('a b'), offset: 1 }))
    expect(isOnText(15, 8)).toBe(false)
  })

  test('a caret in an element or no caret is not on text', () => {
    useDocument(fakeDocument({ offsetNode: { nodeType: 1 }, offset: 0 }))
    expect(isOnText(5, 8)).toBe(false)
    useDocument(fakeDocument(null))
    expect(isOnText(5, 8)).toBe(false)
  })
})

function selected(anchorOffset, focusOffset, node = fakeText('abcde')) {
  return { isCollapsed: anchorOffset === focusOffset, anchorNode: node, anchorOffset, focusNode: node, focusOffset }
}

function pressWith(selection) {
  return { press: { x: 1, y: 2, at: performance.now(), zone: 'flood', selection }, grid: {} }
}

function useSelection(selection) {
  useDocument(fakeDocument(null, glyphRect, selection))
}

describe('selectionMark and sameMark', () => {
  test('a collapsed or missing selection has no mark', () => {
    useSelection(selected(2, 2))
    expect(selectionMark()).toBeNull()
    useSelection(null)
    expect(selectionMark()).toBeNull()
  })

  test('marks match only for the same ends', () => {
    const node = fakeText('abcde')
    useSelection(selected(1, 3, node))
    const mark = selectionMark()
    expect(sameMark(mark, selectionMark())).toBe(true)
    useSelection(selected(1, 4, node))
    expect(sameMark(mark, selectionMark())).toBe(false)
    expect(sameMark(mark, null)).toBe(false)
    expect(sameMark(null, null)).toBe(true)
  })
})

describe('releasePress', () => {
  test('fires when no selection appeared', () => {
    useSelection(null)
    const engine = pressWith(null)
    releasePress(engine)
    expect(fire).toHaveBeenCalledTimes(1)
    expect(engine.press).toBeNull()
  })

  test('fires when a selection made before the press is still unchanged', () => {
    const node = fakeText('abcde')
    useSelection(selected(1, 3, node))
    const engine = pressWith(selectionMark())
    releasePress(engine)
    expect(fire).toHaveBeenCalledTimes(1)
  })

  test('does not fire when a selection appeared during the press', () => {
    useSelection(null)
    const engine = pressWith(null)
    useSelection(selected(1, 3))
    releasePress(engine)
    expect(fire).not.toHaveBeenCalled()
    expect(engine.press).toBeNull()
  })

  test('does not fire when the press was cancelled by the browser', () => {
    useSelection(null)
    const engine = pressWith(null)
    releasePress(engine, false)
    expect(fire).not.toHaveBeenCalled()
    expect(engine.press).toBeNull()
  })
})

describe('cancelSelectingPress', () => {
  test('drops the press once a new selection appears', () => {
    useSelection(null)
    const engine = pressWith(null)
    useSelection(selected(0, 4))
    expect(cancelSelectingPress(engine)).toBe(true)
    expect(engine.press).toBeNull()
  })

  test('keeps the press while the old selection is unchanged or gone', () => {
    const node = fakeText('abcde')
    useSelection(selected(1, 3, node))
    const engine = pressWith(selectionMark())
    expect(cancelSelectingPress(engine)).toBe(false)
    useSelection(selected(2, 2, node))
    expect(cancelSelectingPress(engine)).toBe(false)
    expect(engine.press).not.toBeNull()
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
