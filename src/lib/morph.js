const listeners = new Set()
let key = null

export function subscribeMorph(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function morphKey() {
  return key
}

export function setMorphKey(next) {
  if (next === key) return
  key = next
  listeners.forEach((fn) => fn())
}

export function ownKey(pathname) {
  const project = /^\/project\/([^/]+)\/?$/.exec(pathname)
  if (project) return `project-${project[1]}`
  const post = /^\/writing\/([^/]+)\/?$/.exec(pathname)
  if (post) return `post-${post[1]}`
  return null
}

export function morphName(k) {
  return `m-${String(k).replace(/[^a-zA-Z0-9_-]/g, '-')}`
}

export function namedElements(k, part) {
  const name = `${morphName(k)}-${part}`
  return [...document.querySelectorAll('[style*="view-transition-name"]')].filter((el) => el.style.viewTransitionName === name)
}

export function dedupeNames() {
  const seen = new Set()
  const stripped = []
  for (const el of document.querySelectorAll('[style*="view-transition-name"]')) {
    const name = el.style.viewTransitionName
    if (!name || name === 'none') continue
    if (seen.has(name)) {
      stripped.push([el, name])
      el.style.viewTransitionName = 'none'
    } else seen.add(name)
  }
  return stripped
}
