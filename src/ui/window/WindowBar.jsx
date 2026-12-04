import { useRef } from 'react'
import { useStuck } from './useStuck.js'

const BAR = 'sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-page px-4 py-2 md:top-4 md:items-end md:px-0 md:pt-0 md:pb-1'
const LOOSE = 'md:border-transparent md:bg-transparent'
const STRIP = 'md:before:absolute md:before:inset-x-0 md:before:bottom-full md:before:h-4 md:before:bg-page'

function SizeLabel({ size }) {
  if (!size) return null
  return (
    <b className="font-normal opacity-85">
      {size.width} × {size.height}
    </b>
  )
}

export function WindowBar({ name, size, panel, onClose }) {
  const bar = useRef(null)
  const stuck = useStuck(bar, panel)
  return (
    <div ref={bar} data-window-part="label" className={`${BAR} ${stuck ? STRIP : LOOSE}`}>
      <span className="-ml-px inline-flex h-[18px] items-center gap-2 bg-ink px-1.5 font-mono text-xs text-page">
        <i aria-hidden="true" className="size-1.5 bg-accent" />
        {name}
        <SizeLabel size={size} />
      </span>
      <button
        type="button"
        aria-keyshortcuts="Escape"
        onClick={onClose}
        className="-mr-px inline-flex h-8 cursor-pointer items-center gap-2 border border-line bg-page pr-1.5 pl-2.5 font-mono text-xs text-ink hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:h-6"
      >
        Close
        <kbd aria-hidden="true" className="pointer-coarse:hidden bg-pale px-1 font-mono text-[11px] leading-4 text-ink-soft">
          esc
        </kbd>
      </button>
    </div>
  )
}
