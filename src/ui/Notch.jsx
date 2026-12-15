import { Link } from 'react-router-dom'
import { useFlicker } from '../lib/glitch.js'

const SIZES = {
  sm: 'h-8 px-4 text-xs',
  md: 'h-10 px-6 text-sm',
  lg: 'h-12 px-8 text-base',
}

const TONES = {
  ink: 'bg-ink text-page hover:bg-ink-soft',
  pale: 'bg-pale text-ink hover:bg-line',
}

function notchClassName(size, tone) {
  return `notch relative inline-flex items-center justify-center whitespace-nowrap font-sans font-medium ${SIZES[size] || SIZES.md} ${TONES[tone] || TONES.ink}`
}

function externalLinkProps(href) {
  if (!/^https?:/.test(href)) return { target: undefined, rel: undefined }
  return { target: '_blank', rel: 'noreferrer' }
}

function enterBoth(flicker, onPointerEnter) {
  return (event) => {
    flicker.onPointerEnter(event)
    onPointerEnter?.(event)
  }
}

export function Notch({ as = 'button', href, to, onClick, onPointerEnter, size = 'md', tone = 'ink', className: extraClassName, children, ...rest }) {
  const Tag = as
  const flicker = useFlicker()
  const className = [notchClassName(size, tone), extraClassName].filter(Boolean).join(' ')
  const events = { ...rest, onPointerEnter: enterBoth(flicker, onPointerEnter), onPointerLeave: flicker.onPointerLeave, onClick }
  const inner = (
    <>
      <canvas ref={flicker.ref} aria-hidden="true" className="notch-cells" />
      <span className="relative z-[1] inline-flex items-center gap-2">{children}</span>
    </>
  )
  if (to != null) {
    return (
      <Link to={to} className={className} {...events}>
        {inner}
      </Link>
    )
  }
  if (href != null) {
    return (
      <a href={href} className={className} {...externalLinkProps(href)} {...events}>
        {inner}
      </a>
    )
  }
  return (
    <Tag type={Tag === 'button' ? 'button' : undefined} className={className} {...events}>
      {inner}
    </Tag>
  )
}
