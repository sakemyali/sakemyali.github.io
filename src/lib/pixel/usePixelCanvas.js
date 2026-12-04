import { useEffect, useRef, useState } from 'react'
import { createPointer, createSurface, startSurface } from './surface.js'

export function usePixelCanvas(draw, { cell = 14, animate = true } = {}) {
  const ref = useRef(null)
  const drawRef = useRef(draw)
  const [pointer] = useState(createPointer)

  useEffect(() => {
    drawRef.current = draw
  })

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    return startSurface(createSurface(canvas, drawRef, pointer, cell, animate))
  }, [cell, animate, pointer])

  return { ref, pointer }
}
