import { Link, useResolvedPath } from 'react-router-dom'
import { setMorphKey } from '../lib/morph.js'
import { preload } from '../lib/pages.js'

export function MorphLink({ to, morph, className, children, onClick, onPointerEnter, onFocus, ...rest }) {
  const { pathname } = useResolvedPath(to)
  const warm = () => {
    preload(pathname).catch(() => {})
  }
  return (
    <Link
      to={to}
      className={className}
      onPointerEnter={(e) => {
        if (onPointerEnter) onPointerEnter(e)
        warm()
      }}
      onFocus={(e) => {
        if (onFocus) onFocus(e)
        warm()
      }}
      onClick={(e) => {
        if (onClick) onClick(e)
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.altKey || e.ctrlKey || e.shiftKey) return
        setMorphKey(morph)
      }}
      {...rest}
    >
      {children}
    </Link>
  )
}
