import { useCrumble } from '../lib/glitch.js'

function classNames(...names) {
  return names.filter(Boolean).join(' ')
}

export function Glitch({ as = 'span', className, children }) {
  const Tag = as
  return <Tag className={className}>{children}</Tag>
}

export function GlitchBox({ className, children }) {
  const { box, overlay, onPointerEnter, onPointerLeave } = useCrumble()
  return (
    <div ref={box} className={classNames('glitch-box', className)} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      {children}
      <canvas ref={overlay} aria-hidden="true" className="crumble" />
    </div>
  )
}
