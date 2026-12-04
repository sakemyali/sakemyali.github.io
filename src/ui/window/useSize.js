import { useEffect, useState } from 'react'

export function sizeOf(element) {
  return { width: Math.round(element.offsetWidth), height: Math.round(element.offsetHeight) }
}

export function sizedPart(panel) {
  return panel.querySelector('[data-window-size]') || panel
}

export function useSize(ref, active) {
  const [size, setSize] = useState(null)
  useEffect(() => {
    const element = ref.current && sizedPart(ref.current)
    if (!active || !element) return
    const observer = new ResizeObserver(() => setSize(sizeOf(element)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, active])
  return size
}
