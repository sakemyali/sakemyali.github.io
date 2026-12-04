const CORNERS = [
  { left: 0, top: 0 },
  { left: '100%', top: 0 },
  { left: 0, top: '100%' },
  { left: '100%', top: '100%' },
]

export function Corners({ phone }) {
  return (
    <span data-window-part="frame" aria-hidden="true" className={`pointer-events-none absolute inset-0 z-[1] ${phone ? 'max-md:inset-[9px]' : 'max-md:hidden'}`}>
      <i className="absolute inset-0 border border-ink" />
      {CORNERS.map((corner, index) => (
        <i key={index} className="plan-anchor" style={corner} />
      ))}
    </span>
  )
}
