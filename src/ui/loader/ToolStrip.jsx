import { SWATCHES, TOOLS } from './tools.js'

function ToolIcon({ tool }) {
  return (
    <i data-tool={tool.key} title={tool.label}>
      <svg viewBox={tool.box} aria-hidden="true">
        {tool.fill && <path d={tool.fill} fill="currentColor" />}
        {tool.cut && <path d={tool.cut} fill="none" stroke="var(--page)" strokeWidth="1.2" strokeLinecap="round" />}
        {tool.line && <path d={tool.line} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
    </i>
  )
}

export function ToolStrip({ stripRef, swatchRef }) {
  return (
    <div ref={stripRef} className="tool-strip">
      {TOOLS.map((tool) => (
        <ToolIcon key={tool.key} tool={tool} />
      ))}
      <span className="tool-swatches">
        {SWATCHES.map((swatch) => (
          <b key={swatch.key} ref={swatch.key === 'accent' ? swatchRef : undefined} data-swatch={swatch.key} style={{ background: swatch.colour }} />
        ))}
      </span>
    </div>
  )
}
