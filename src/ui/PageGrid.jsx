import { useEffect, useRef } from 'react'
import { createEngine } from '../lab/engine.js'
import { VARIANTS } from '../lab/variants.js'
import { PALETTES } from '../lab/colour.js'
import { reducedMotion } from '../lib/pixel.js'

const VARIANT_KEYS = '123456'
const PALETTE_KEYS = 'qwer'

export function PageGrid({ engineRef }) {
  const ref = useRef(null)

  useEffect(() => {
    const engine = createEngine(ref.current, { variant: VARIANTS[4], palette: PALETTES[0], reduced: reducedMotion(), page: true })
    if (engineRef) engineRef.current = engine
    const onKey = (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.key.length !== 1) return
      if (ev.target instanceof Element && ev.target.closest('input, textarea, select, [contenteditable]')) return
      const key = ev.key.toLowerCase()
      const v = VARIANT_KEYS.indexOf(key)
      const p = PALETTE_KEYS.indexOf(key)
      if (v >= 0 && VARIANTS[v]) engine.setVariant(VARIANTS[v])
      if (p >= 0 && PALETTES[p]) engine.setPalette(PALETTES[p])
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      engine.destroy()
      if (engineRef && engineRef.current === engine) engineRef.current = null
    }
  }, [engineRef])

  return <canvas ref={ref} aria-hidden="true" className="page-grid" />
}
