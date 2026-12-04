const locks = new WeakMap()

export function lockScroll(style) {
  let lock = locks.get(style)
  if (!lock) {
    lock = { overflow: style.overflow, gutter: style.scrollbarGutter, owners: new Set() }
    locks.set(style, lock)
    style.scrollbarGutter = 'stable'
    style.overflow = 'hidden'
  }

  function release() {
    if (!lock.owners.delete(release) || lock.owners.size) return
    style.overflow = lock.overflow
    style.scrollbarGutter = lock.gutter
    locks.delete(style)
  }

  lock.owners.add(release)
  return release
}
