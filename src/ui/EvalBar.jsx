import { useEffect, useState } from 'react'
import { clamp } from '../lib/motion.js'

const HEIGHT = 308

function scrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight
  if (max <= 0) return 0
  return clamp(window.scrollY / max)
}

function useScrollProgress() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const pending = { frame: 0 }
    const measure = () => {
      pending.frame = 0
      setProgress(scrollProgress())
    }
    const request = () => {
      if (!pending.frame) pending.frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(pending.frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [])

  return progress
}

export function EvalBar() {
  const progress = useScrollProgress()

  return (
    <div aria-hidden="true" className="eval-bar" style={{ height: HEIGHT }}>
      <div className="eval-bar-fill" style={{ transform: `scaleY(${progress})` }} />
    </div>
  )
}
