import { useId, useLayoutEffect, useRef } from 'react'
import { hoverIn, hoverOut, register, unregister } from '../../lib/plan.js'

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
