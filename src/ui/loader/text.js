export function measureType(el) {
  const styles = new Map()
  const chars = []
  const range = document.createRange()
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement
    if (!parent || parent.closest('.sr-only')) continue
    collectChars(node, styleOf(styles, parent), range, chars)
  }
  if (!chars.length) return null
  return { el, chars, range }
}

function styleOf(styles, parent) {
  if (!styles.has(parent)) {
    const computed = getComputedStyle(parent)
    styles.set(parent, { font: `${computed.fontStyle} ${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`, color: computed.color })
  }
  return styles.get(parent)
}

function collectChars(node, style, range, chars) {
  const text = node.data
  for (let i = 0; i < text.length; i++) {
    if (/\s/.test(text[i])) continue
    range.setStart(node, i)
    range.setEnd(node, i + 1)
    const rect = range.getBoundingClientRect()
    if (!rect.width || !rect.height) continue
    chars.push({ ch: text[i], node, i, ...style })
  }
}

function baselineOf(char, rect) {
  const probe = document.createElement('span')
  probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'
  char.node.parentNode.insertBefore(probe, char.node.nextSibling)
  const y = probe.getBoundingClientRect().top
  probe.remove()
  return y - rect.top
}

export function locateType(typing) {
  const baselines = new Map()
  typing.live = typing.chars.map((char) => {
    typing.range.setStart(char.node, char.i)
    typing.range.setEnd(char.node, char.i + 1)
    const rect = typing.range.getBoundingClientRect()
    if (!baselines.has(char.font)) baselines.set(char.font, baselineOf(char, rect))
    return { x: rect.left, y: rect.top, w: rect.width, h: rect.height, base: baselines.get(char.font) }
  })
}

export function typedCount(typing, t) {
  let count = 0
  while (count < typing.at.length && typing.at[count] <= t) count++
  return count
}

export function insertionPoint(typing, index) {
  const live = typing.live
  const char = live[Math.min(index, live.length - 1)]
  const x = index < live.length ? char.x : char.x + char.w
  return { x, y: char.y, h: char.h }
}

export function caretTip(typing, index) {
  const point = insertionPoint(typing, index)
  return { x: point.x + 9, y: point.y + point.h * 0.55 }
}
