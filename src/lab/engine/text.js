export function holdsPoint(rect, x, y) {
  return Boolean(rect) && rect.width > 0 && rect.height > 0 && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
}

function caretAt(x, y) {
  if (document.caretPositionFromPoint) {
    const position = document.caretPositionFromPoint(x, y)
    return position && { node: position.offsetNode, offset: position.offset }
  }
  const range = document.caretRangeFromPoint?.(x, y)
  return range && { node: range.startContainer, offset: range.startOffset }
}

function characterRect(node, index) {
  if (index < 0 || index >= node.length || /\s/.test(node.data[index])) return null
  const range = document.createRange()
  range.setStart(node, index)
  range.setEnd(node, index + 1)
  return range.getBoundingClientRect()
}

export function isOnText(x, y) {
  const caret = caretAt(x, y)
  if (!caret || caret.node?.nodeType !== Node.TEXT_NODE) return false
  return [caret.offset - 1, caret.offset].some((index) => holdsPoint(characterRect(caret.node, index), x, y))
}

export function selectionMark() {
  const selection = document.getSelection()
  if (!selection || selection.isCollapsed) return null
  return [selection.anchorNode, selection.anchorOffset, selection.focusNode, selection.focusOffset]
}

export function sameMark(first, second) {
  if (!first || !second) return first === second
  return first.every((value, index) => value === second[index])
}
