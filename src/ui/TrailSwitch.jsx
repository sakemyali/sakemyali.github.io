import { useTrail } from './useTrail.js'

export function TrailSwitch({ style }) {
  const [on, toggle] = useTrail()

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={toggle}
      data-part="Trail switch"
      className="intro-nav label nav-link cursor-pointer whitespace-nowrap text-ink"
      style={style}
    >
      Trail<span aria-hidden="true" className="ml-1 text-ink-faint">{on ? 'on' : 'off'}</span>
    </button>
  )
}
