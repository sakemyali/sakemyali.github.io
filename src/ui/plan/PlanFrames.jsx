import { useEffect, useReducer } from 'react'
import { frameList } from '../../lib/plan.js'
import { usePlanVersion } from './usePlanVersion.js'

const CORNERS = [
  { left: 0, top: 0 },
  { left: '100%', top: 0 },
  { left: 0, top: '100%' },
  { left: '100%', top: '100%' },
]

function increment(count) {
  return count + 1
}

function useRepaintOnViewportChange(repaint) {
  useEffect(() => {
    window.addEventListener('resize', repaint)
    window.addEventListener('scroll', repaint, { passive: true })
    return () => {
      window.removeEventListener('resize', repaint)
      window.removeEventListener('scroll', repaint)
    }
  }, [repaint])
}

function useRepaintOnResize(element, repaint) {
  useEffect(() => {
    if (!element) return
    const observer = new ResizeObserver(repaint)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element, repaint])
}

function PlanFrame({ frame, scrollX, scrollY }) {
  const rect = frame.el.getBoundingClientRect()
  if (!rect.width && !rect.height) return null
  return (
    <div className="plan-frame" data-state={frame.state} style={{ top: rect.top + scrollY, left: rect.left + scrollX, width: rect.width, height: rect.height }}>
      {CORNERS.map((corner, index) => (
        <i key={index} className="plan-anchor" style={corner} />
      ))}
      <span className="plan-tag">
        <i />
        {frame.name}
        <b>
          {Math.round(rect.width)} × {Math.round(rect.height)}
        </b>
      </span>
    </div>
  )
}

export function PlanFrames() {
  usePlanVersion()
  const [, repaint] = useReducer(increment, 0)
  const frames = frameList()
  const hovered = frames.find((frame) => frame.state === 'hover')?.el || null

  useRepaintOnViewportChange(repaint)
  useRepaintOnResize(hovered, repaint)

  if (!frames.length) return null

  return (
    <div aria-hidden="true" className="plan-frames">
      {frames.map((frame) => (
        <PlanFrame key={frame.id} frame={frame} scrollX={window.scrollX} scrollY={window.scrollY} />
      ))}
    </div>
  )
}
