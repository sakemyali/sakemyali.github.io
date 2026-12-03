import { useCrumble } from '../lib/glitch.js'

function cx(...names) {
  return names.filter(Boolean).join(' ')
}

export function Glitch({ as = 'span', className, children }) {
  const Tag = as
  return <Tag className={className}>{children}</Tag>
}

export function GlitchImage({ src, alt, className }) {
  const { box, overlay, onPointerEnter, onPointerLeave } = useCrumble()
  return (
    <div ref={box} className={cx('glitch-box', className)} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      <img src={src} alt={alt} className="block h-full w-full object-cover" />
      <canvas ref={overlay} aria-hidden="true" className="crumble" />
    </div>
  )
}

export function GlitchBox({ className, children }) {
  const { box, overlay, onPointerEnter, onPointerLeave } = useCrumble()
  return (
    <div ref={box} className={cx('glitch-box', className)} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      {children}
      <canvas ref={overlay} aria-hidden="true" className="crumble" />
    </div>
  )
}
