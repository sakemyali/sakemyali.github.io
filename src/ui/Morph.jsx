import { Link, useResolvedPath } from 'react-router-dom'
import { setMorphKey } from '../lib/morph.js'
import { preload } from '../lib/pages.js'

function isPlainLeftClick(event) {
  return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.altKey && !event.ctrlKey && !event.shiftKey
}

function warm(pathname) {
  preload(pathname).catch(() => {})
}

export function MorphLink({ to, morph, className, children, onClick, onPointerEnter, onFocus, ...rest }) {
  const { pathname } = useResolvedPath(to)

  const handlePointerEnter = (event) => {
    if (onPointerEnter) onPointerEnter(event)
    warm(pathname)
  }

  const handleFocus = (event) => {
    if (onFocus) onFocus(event)
    warm(pathname)
  }

  const handleClick = (event) => {
    if (onClick) onClick(event)
    if (isPlainLeftClick(event)) setMorphKey(morph)
  }

  return (
    <Link to={to} className={className} onPointerEnter={handlePointerEnter} onFocus={handleFocus} onClick={handleClick} {...rest}>
      {children}
    </Link>
  )
}
