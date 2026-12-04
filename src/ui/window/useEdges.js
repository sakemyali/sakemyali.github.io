import { useEffect, useState } from 'react'

const NONE = { start: false, end: false }

function edgesOf(element) {
  const rest = element.scrollWidth - element.clientWidth - element.scrollLeft
  return { start: element.scrollLeft > 1, end: rest > 1 }
}

export function useEdges(ref) {
  const [edges, setEdges] = useState(NONE)
  useEffect(() => {
    const element = ref.current
    const update = () => setEdges(edgesOf(element))
    const observer = new ResizeObserver(update)
    observer.observe(element)
    observer.observe(element.firstElementChild)
    element.addEventListener('scroll', update, { passive: true })
    return () => {
      observer.disconnect()
      element.removeEventListener('scroll', update)
    }
  }, [ref])
  return edges
}
