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
      className="intro-nav trail-switch label inline-flex cursor-pointer items-center gap-2 whitespace-nowrap text-ink"
      style={style}
    >
      Trail
      <span aria-hidden="true" className="trail-track">
        <span className="trail-knob" />
      </span>
    </button>
  )
}
