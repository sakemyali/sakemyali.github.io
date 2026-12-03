import { matchPath } from 'react-router-dom'
import { preloadFigure } from '../figures/index.jsx'
import { ownKey } from './morph.js'

const lab = import.meta.glob('../pages/Lab.jsx')

export const PAGES = [
  { path: '/', load: () => import('../pages/Home.jsx') },
  { path: '/project/:slug', load: () => import('../pages/Project.jsx') },
  { path: '/writing', load: () => import('../pages/Writing.jsx') },
  { path: '/writing/:slug', load: () => import('../pages/Article.jsx') },
  { path: '/lab', load: () => (lab['../pages/Lab.jsx'] || (() => import('../pages/NotFound.jsx')))() },
  { path: '*', load: () => import('../pages/NotFound.jsx') },
]

export const loaded = new Map()

export function pageFor(pathname) {
  return PAGES.find((p) => p.path === '*' || matchPath(p.path, pathname))
}

export function loadPage(pathname) {
  const page = pageFor(pathname)
  if (loaded.has(page.path)) return Promise.resolve(page)
  return page.load().then((m) => {
    loaded.set(page.path, m.default)
    return page
  })
}

export function preload(pathname) {
  const key = ownKey(pathname)
  const figure = key && key.startsWith('project-') ? preloadFigure(key.slice(8)) : null
  return Promise.all([loadPage(pathname), figure]).then(([page]) => page)
}
