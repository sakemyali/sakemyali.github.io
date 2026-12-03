import { useEffect, useId, useLayoutEffect, useReducer, useRef, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { frameList, getVersion, hoverIn, hoverOut, layerList, layersShown, ready, register, subscribe, unregister } from '../lib/plan.js'

export function Plan({ name, as = 'div', carry = false, className, children, ...rest }) {
  const Tag = as
  const ref = useRef(null)
  const id = useId()

  useLayoutEffect(() => {
    register(id, ref.current, name, carry)
    return () => unregister(id)
  }, [id, name, carry])

  return (
    <Tag ref={ref} className={className} onPointerEnter={() => hoverIn(id)} onPointerLeave={() => hoverOut(id)} {...rest}>
      {children}
    </Tag>
  )
}

function useStore() {
  useSyncExternalStore(subscribe, getVersion)
}

export function PlanLayers() {
  useStore()
  const shown = layersShown()
  const list = layerList()
  const built = list.filter((l) => l.built).length

  return (
    <aside aria-hidden="true" className="plan-layers" data-open={shown ? '' : undefined}>
      <div className="plan-layers-head label">
        <span>Layers</span>
        <span>
          {built} / {list.length} built
        </span>
      </div>
      <ul>
        {list.map((l) => (
          <li key={l.id} data-built={l.built ? '' : undefined}>
            <i />
            {l.name}
          </li>
        ))}
      </ul>
    </aside>
  )
}

export function PlanFrames() {
  useStore()
  const [, bump] = useReducer((n) => n + 1, 0)
  const frames = frameList()
  const hovered = frames.find((f) => f.state === 'hover')?.el || null

  useEffect(() => {
    window.addEventListener('resize', bump)
    window.addEventListener('scroll', bump, { passive: true })
    return () => {
      window.removeEventListener('resize', bump)
      window.removeEventListener('scroll', bump)
    }
  }, [])

  useEffect(() => {
    if (!hovered) return
    const ro = new ResizeObserver(bump)
    ro.observe(hovered)
    return () => ro.disconnect()
  }, [hovered])

  if (!frames.length) return null
  const sx = window.scrollX
  const sy = window.scrollY

  return (
    <div aria-hidden="true" className="plan-frames">
      {frames.map((f) => {
        const r = f.el.getBoundingClientRect()
        if (!r.width && !r.height) return null
        return (
          <div key={f.id} className="plan-frame" data-state={f.state} style={{ top: r.top + sy, left: r.left + sx, width: r.width, height: r.height }}>
            <i className="plan-anchor" style={{ left: 0, top: 0 }} />
            <i className="plan-anchor" style={{ left: '100%', top: 0 }} />
            <i className="plan-anchor" style={{ left: 0, top: '100%' }} />
            <i className="plan-anchor" style={{ left: '100%', top: '100%' }} />
            <span className="plan-tag">
              <i />
              {f.name}
              <b>
                {Math.round(r.width)} × {Math.round(r.height)}
              </b>
            </span>
          </div>
        )
      })}
    </div>
  )
}

export function PlanStart() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    ready(pathname)
  }, [pathname])
  return null
}
