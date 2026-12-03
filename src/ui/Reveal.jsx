export function Reveal({ as = 'span', className, children, delay = 0 }) {
  const Tag = as
  const base = 0.5 * delay

  if (typeof children !== 'string' && typeof children !== 'number') {
    return (
      <Tag className={className}>
        <span className="reveal-char" style={{ '--d': `${base.toFixed(3)}s` }}>
          {children}
        </span>
      </Tag>
    )
  }

  const text = String(children)
  const parts = text.split(/(\s+)/)
  const count = Math.max(1, text.replace(/\s/g, '').length)
  let n = 0

  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {parts.map((part, w) => {
          if (!part || /^\s+$/.test(part)) return part
          return (
            <span key={w} className="reveal-word">
              {[...part].map((ch, k) => {
                const e = count > 1 ? n / (count - 1) : 0
                n++
                return (
                  <span key={k} className="reveal-char" style={{ '--d': `${(base + 0.2 * e).toFixed(3)}s` }}>
                    {ch}
                  </span>
                )
              })}
            </span>
          )
        })}
      </span>
    </Tag>
  )
}
