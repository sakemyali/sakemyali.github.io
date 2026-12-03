import { matchPath } from 'react-router-dom'
import { preloadFigure } from '../figures/index.jsx'
import { ownKey } from './morph.js'

const PROJECT_PREFIX = 'project-'
const labModules = import.meta.glob('../pages/Lab.jsx')

function loadLab() {
  const loadLabModule = labModules['../pages/Lab.jsx']
  if (loadLabModule) return loadLabModule()
  return import('../pages/NotFound.jsx')
}

export const PAGES = [
  { path: '/', load: () => import('../pages/Home.jsx') },
  { path: '/project/:slug', load: () => import('../pages/Project.jsx') },
  { path: '/writing', load: () => import('../pages/Writing.jsx') },
  { path: '/writing/:slug', load: () => import('../pages/Article.jsx') },
  { path: '/lab', load: loadLab },
  { path: '*', load: () => import('../pages/NotFound.jsx') },
]

export const loaded = new Map()

export function pageFor(pathname) {
  return PAGES.find((page) => page.path === '*' || matchPath(page.path, pathname))
}

export function loadPage(pathname) {
  const page = pageFor(pathname)
  if (loaded.has(page.path)) return Promise.resolve(page)
  return page.load().then((module) => {
    loaded.set(page.path, module.default)
    return page
  })
}

function preloadProjectFigure(pathname) {
  const key = ownKey(pathname)
  if (!key || !key.startsWith(PROJECT_PREFIX)) return null
  return preloadFigure(key.slice(PROJECT_PREFIX.length))
}

export function preload(pathname) {
  return Promise.all([loadPage(pathname), preloadProjectFigure(pathname)]).then(([page]) => page)
}
