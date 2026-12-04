import { useEffect, useState } from 'react'

function covers(bar, panel) {
  return panel.getBoundingClientRect().top < bar.getBoundingClientRect().bottom - 1
}

export function useStuck(bar, panel) {
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    const scroller = bar.current?.closest('dialog')
    if (!scroller) return
    const update = () => setStuck(covers(bar.current, panel.current))
    scroller.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      scroller.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [bar, panel])
  return stuck
}
