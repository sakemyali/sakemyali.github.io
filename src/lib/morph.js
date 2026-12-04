const listeners = new Set()
let currentKey = null

export function subscribeMorph(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function morphKey() {
  return currentKey
}

export function setMorphKey(next) {
  if (next === currentKey) return
  currentKey = next
  listeners.forEach((listener) => listener())
}

export function ownKey(pathname) {
  const project = /^\/project\/([^/]+)\/?$/.exec(pathname)
  if (project) return `project-${project[1]}`
  const post = /^\/writing\/([^/]+)\/?$/.exec(pathname)
  if (post) return `post-${post[1]}`
  return null
}

export function morphName(key) {
  return `m-${String(key).replace(/[^a-zA-Z0-9_-]/g, '-')}`
}

function elementsWithTransitionName() {
  return document.querySelectorAll('[style*="view-transition-name"]')
}

export function namedElements(key, part) {
  const name = `${morphName(key)}-${part}`
  return [...elementsWithTransitionName()].filter((element) => element.style.viewTransitionName === name)
}

export function dedupeNames() {
  const seen = new Set()
  const stripped = []
  for (const element of elementsWithTransitionName()) {
    const name = element.style.viewTransitionName
    if (!name || name === 'none') continue
    if (!seen.has(name)) {
      seen.add(name)
      continue
    }
    stripped.push([element, name])
    element.style.viewTransitionName = 'none'
  }
  return stripped
}
