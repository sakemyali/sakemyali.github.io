import { lazy, Suspense, useMemo } from 'react'

const LOADERS = {
  'options-pricing': () => import('./OptionsPaths.jsx'),
  'layered-security-bench': () => import('./LayersToggle.jsx'),
  fyp: () => import('./HashChain.jsx'),
  ichack26: () => import('./Terrain.jsx'),
  japonette: () => import('./Terminal.jsx'),
  minishell: () => import('./ShellPipeline.jsx'),
  'push-swap': () => import('./PushSwap.jsx'),
  stack: () => import('./StackStrip.jsx'),
}

const ready = new Map()

function remember(slug) {
  return LOADERS[slug]()
    .then((loaded) => {
      ready.set(slug, loaded.default)
      return loaded
    })
    .catch(() => ({ default: () => null }))
}

const LAZY = Object.fromEntries(Object.keys(LOADERS).map((slug) => [slug, lazy(() => remember(slug))]))

// eslint-disable-next-line react-refresh/only-export-components
export function preloadFigure(slug) {
  if (!LOADERS[slug] || ready.has(slug)) return Promise.resolve()
  return remember(slug).then(() => undefined)
}

const HEIGHTS = { hero: 480, row: 126, card: 200 }

export function Figure({ slug, size = 'card' }) {
  const Component = useMemo(() => ready.get(slug) || LAZY[slug], [slug])
  if (!Component) return null
  return (
    <div data-grid-skip="" className="contents">
      <Suspense fallback={<div className="w-full" style={{ height: HEIGHTS[size] || HEIGHTS.card }} />}>
        <Component size={size} />
      </Suspense>
    </div>
  )
}
