import { useEffect, useState } from 'react'

export const REVEAL_TRAVEL = 8

export function travelAfter(travel, step) {
  if (step === 0) return travel
  return Math.sign(step) === Math.sign(travel) ? travel + step : step
}

export function nextReveal(state, y, travel, height) {
  if (y <= 0) return 'rest'
  if (state === 'rest' && y <= height) return 'rest'
  if (y <= height && travel >= REVEAL_TRAVEL) return 'rest'
  if (travel <= -REVEAL_TRAVEL) return 'shown'
  if (travel >= REVEAL_TRAVEL && state === 'shown') return 'hidden'
  if (state === 'rest') return 'away'
  return state
}

export function useTopbarReveal() {
  const [state, setState] = useState('rest')

  useEffect(() => {
    const memo = { y: window.scrollY, travel: 0, state: 'rest', frame: 0 }
    const measure = () => {
      memo.frame = 0
      const y = window.scrollY
      memo.travel = travelAfter(memo.travel, y - memo.y)
      memo.y = y
      const height = document.querySelector('[data-topbar]')?.offsetHeight ?? 0
      memo.state = nextReveal(memo.state, y, memo.travel, height)
      setState(memo.state)
    }
    const request = () => {
      if (!memo.frame) memo.frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', request, { passive: true })
    return () => {
      cancelAnimationFrame(memo.frame)
      window.removeEventListener('scroll', request)
    }
  }, [])

  return state
}
