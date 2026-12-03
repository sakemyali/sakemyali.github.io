import { useEffect, useRef } from 'react'
import { createEngine } from '../lab/engine.js'
import { VARIANTS } from '../lab/variants.js'
import { PALETTES } from '../lab/colour.js'
import { reducedMotion } from '../lib/pixel.js'

const VARIANT_KEYS = '123456'
const PALETTE_KEYS = 'qwer'

function isShortcut(event) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.key.length !== 1) return false
  return !(event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]'))
}

function applyShortcut(engine, event) {
  if (!isShortcut(event)) return
  const key = event.key.toLowerCase()
  const variantIndex = VARIANT_KEYS.indexOf(key)
  const paletteIndex = PALETTE_KEYS.indexOf(key)
  if (variantIndex >= 0 && VARIANTS[variantIndex]) engine.setVariant(VARIANTS[variantIndex])
  if (paletteIndex >= 0 && PALETTES[paletteIndex]) engine.setPalette(PALETTES[paletteIndex])
}

export function PageGrid({ engineRef }) {
  const ref = useRef(null)

  useEffect(() => {
    const engine = createEngine(ref.current, { variant: VARIANTS[4], palette: PALETTES[0], reduced: reducedMotion(), page: true })
    if (engineRef) engineRef.current = engine
    const onKey = (event) => applyShortcut(engine, event)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      engine.destroy()
      if (engineRef && engineRef.current === engine) engineRef.current = null
    }
  }, [engineRef])

  return <canvas ref={ref} aria-hidden="true" className="page-grid" />
}
