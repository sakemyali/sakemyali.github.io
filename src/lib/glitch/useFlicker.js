import { useCallback, useEffect, useRef } from 'react'
import { reducedMotion } from '../pixel/reducedMotion.js'
import { matchCanvasSize } from './canvasSize.js'

const FLICKER = ['#FF4A1C', '#0B0B0C', '#A9A9A3', '#E3E3DE']
const FLICK_CELL = 9
const FLICK_TICK = 130
const FLICK_CHANCE = 0.14

function paintFlicker(canvas) {
  if (!canvas || !canvas.parentElement) return
  const rect = canvas.parentElement.getBoundingClientRect()
  const dpr = matchCanvasSize(canvas, rect)
  const context = canvas.getContext('2d')
  context.setTransform(dpr, 0, 0, dpr, 0, 0)
  context.clearRect(0, 0, rect.width, rect.height)
  for (let y = 0; y < rect.height; y += FLICK_CELL) {
    for (let x = 0; x < rect.width; x += FLICK_CELL) {
      if (Math.random() >= FLICK_CHANCE) continue
      context.fillStyle = FLICKER[Math.floor(Math.random() * FLICKER.length)]
      context.fillRect(x, y, FLICK_CELL, FLICK_CELL)
    }
  }
}

function stopFlicker(timer, canvas) {
  clearInterval(timer.current)
  timer.current = 0
  if (canvas) canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
}

export function useFlicker() {
  const ref = useRef(null)
  const timer = useRef(0)

  const clear = useCallback(() => stopFlicker(timer, ref.current), [])

  const onPointerEnter = useCallback((event) => {
    if (event.pointerType === 'touch' || reducedMotion() || timer.current) return
    paintFlicker(ref.current)
    timer.current = setInterval(() => paintFlicker(ref.current), FLICK_TICK)
  }, [])

  useEffect(() => clear, [clear])

  return { ref, onPointerEnter, onPointerLeave: clear }
}
