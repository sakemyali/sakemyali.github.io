import { useCallback, useEffect, useRef } from 'react'
import { reducedMotion } from './pixel.js'

const BLOCK = 14
const REACH = 0.62
const REROLL = 90

function hash(a, b, c) {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1442695041)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

function intrinsic(media) {
  if (media instanceof HTMLImageElement) return [media.naturalWidth, media.naturalHeight]
  if (media instanceof HTMLVideoElement) return [media.videoWidth, media.videoHeight]
  return [media.width, media.height]
}

export function useCrumble() {
  const box = useRef(null)
  const overlay = useRef(null)
  const stop = useRef(null)

  const onPointerEnter = useCallback((e) => {
    if (e.pointerType === 'touch' || reducedMotion() || stop.current) return
    const el = box.current
    const out = overlay.current
    if (!el || !out) return
    const ctx = out.getContext('2d')
    const small = document.createElement('canvas')
    const sctx = small.getContext('2d', { willReadFrequently: true })
    let raf = 0

    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const r = el.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const pw = Math.round(r.width * dpr)
      const ph = Math.round(r.height * dpr)
      if (out.width !== pw || out.height !== ph) {
        out.width = pw
        out.height = ph
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, r.width, r.height)
      const cols = Math.floor(r.width / BLOCK)
      const rows = Math.floor(r.height / BLOCK)
      const media = el.querySelector('img, video, canvas:not(.crumble):not(.notch-cells)')
      if (!cols || !rows || !media) return
      const [iw, ih] = intrinsic(media)
      if (!iw || !ih) return
      if (small.width !== cols || small.height !== rows) {
        small.width = cols
        small.height = rows
      }
      const mr = media.getBoundingClientRect()
      const scale = Math.max(mr.width / iw, mr.height / ih)
      const sw = mr.width / scale
      const sh = mr.height / scale
      sctx.imageSmoothingQuality = 'high'
      sctx.clearRect(0, 0, cols, rows)
      let data
      try {
        sctx.drawImage(media, (iw - sw) / 2, (ih - sh) / 2, sw, sh, (mr.left - r.left) / BLOCK, (mr.top - r.top) / BLOCK, mr.width / BLOCK, mr.height / BLOCK)
        data = sctx.getImageData(0, 0, cols, rows).data
      } catch {
        return
      }
      const reach = REACH * Math.min(cols, rows)
      const step = Math.floor(now / REROLL)
      for (let j = 0; j < rows; j++) {
        const dy = Math.min(j, rows - 1 - j)
        for (let i = 0; i < cols; i++) {
          const d = Math.hypot(Math.min(i, cols - 1 - i), dy)
          if (d >= reach) continue
          const p = (1 - d / reach) ** 2
          if (hash(i, j, step) >= p) continue
          const k = (j * cols + i) * 4
          const a = data[k + 3]
          if (a < 8) continue
          ctx.fillStyle = `rgba(${data[k]}, ${data[k + 1]}, ${data[k + 2]}, ${(a / 255).toFixed(3)})`
          ctx.fillRect(i * BLOCK, j * BLOCK, BLOCK - 1, BLOCK - 1)
        }
      }
    }
    raf = requestAnimationFrame(frame)
    stop.current = () => {
      cancelAnimationFrame(raf)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, out.width, out.height)
      stop.current = null
    }
  }, [])

  const onPointerLeave = useCallback(() => {
    if (stop.current) stop.current()
  }, [])

  useEffect(() => () => stop.current && stop.current(), [])

  return { box, overlay, onPointerEnter, onPointerLeave }
}

const FLICKER = ['#FF4A1C', '#0B0B0C', '#A9A9A3', '#E3E3DE']
const FLICK_CELL = 9
const FLICK_TICK = 130

export function useFlicker() {
  const ref = useRef(null)
  const timer = useRef(0)

  const clear = useCallback(() => {
    clearInterval(timer.current)
    timer.current = 0
    const c = ref.current
    if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height)
  }, [])

  const tick = useCallback(() => {
    const c = ref.current
    if (!c || !c.parentElement) return
    const r = c.parentElement.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const pw = Math.round(r.width * dpr)
    const ph = Math.round(r.height * dpr)
    if (c.width !== pw || c.height !== ph) {
      c.width = pw
      c.height = ph
    }
    const ctx = c.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, r.width, r.height)
    for (let y = 0; y < r.height; y += FLICK_CELL) {
      for (let x = 0; x < r.width; x += FLICK_CELL) {
        if (Math.random() >= 0.14) continue
        ctx.fillStyle = FLICKER[Math.floor(Math.random() * FLICKER.length)]
        ctx.fillRect(x, y, FLICK_CELL, FLICK_CELL)
      }
    }
  }, [])

  const onPointerEnter = useCallback(
    (e) => {
      if (e.pointerType === 'touch' || reducedMotion() || timer.current) return
      tick()
      timer.current = setInterval(tick, FLICK_TICK)
    },
    [tick],
  )

  useEffect(() => clear, [clear])

  return { ref, onPointerEnter, onPointerLeave: clear }
}
