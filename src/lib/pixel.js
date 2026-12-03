import { useEffect, useRef, useState } from 'react'
import { getPointer, onPointer } from './pointer.js'

export const colours = {
  ink: '#0B0B0C',
  accent: '#FF4A1C',
  pale: '#E3E3DE',
  mid: '#A9A9A3',
  dark: '#55554F',
  faint: '#EDEDE8',
}

export function reducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function seeded(seed) {
  let a = (Number(seed) || 0) >>> 0
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function gaussian(random) {
  let u = 0
  while (u === 0) u = random()
  const v = random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export function fillCell(ctx, col, row, cell, colour) {
  ctx.fillStyle = colour
  ctx.fillRect(col * cell + 1, row * cell + 1, cell - 1, cell - 1)
}

export function usePixelCanvas(draw, { cell = 14, animate = true } = {}) {
  const ref = useRef(null)
  const drawRef = useRef(draw)
  const [pointer] = useState(() => ({ x: -1, y: -1, col: -1, row: -1, inside: false, down: false }))

  useEffect(() => {
    drawRef.current = draw
  })

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const still = !animate || reducedMotion()
    const born = performance.now()
    let width = 0
    let height = 0
    let dpr = 1
    let raf = 0
    let visible = false

    const locate = () => {
      const rect = canvas.getBoundingClientRect()
      const g = getPointer()
      pointer.x = g.x - rect.left
      pointer.y = g.y - rect.top
      pointer.inside = g.active && pointer.x >= 0 && pointer.y >= 0 && pointer.x < rect.width && pointer.y < rect.height
      pointer.col = Math.floor(pointer.x / cell)
      pointer.row = Math.floor(pointer.y / cell)
    }

    const frame = () => {
      raf = 0
      locate()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      drawRef.current(ctx, {
        width,
        height,
        cols: Math.ceil(width / cell),
        rows: Math.ceil(height / cell),
        cell,
        time: (performance.now() - born) / 1000,
        pointer,
      })
      if (visible && !still) raf = requestAnimationFrame(frame)
    }

    const request = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      if (raf) cancelAnimationFrame(raf)
      frame()
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) request()
      else if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    })
    io.observe(canvas)

    const off = onPointer(() => {
      if (!still) return
      const was = pointer.inside
      locate()
      if (was || pointer.inside) request()
    })
    const down = (e) => {
      const rect = canvas.getBoundingClientRect()
      if (e.clientX >= rect.left && e.clientX < rect.right && e.clientY >= rect.top && e.clientY < rect.bottom) {
        pointer.down = true
        request()
      }
    }
    const up = () => {
      if (!pointer.down) return
      pointer.down = false
      request()
    }
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      off()
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [cell, animate, pointer])

  return { ref, pointer }
}
