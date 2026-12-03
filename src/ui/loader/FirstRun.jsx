import { useEffect, useRef } from 'react'
import { startFirstRun } from './firstRunSession.js'
import { ToolStrip } from './ToolStrip.jsx'

export function FirstRun({ path, onDone }) {
  const canvasRef = useRef(null)
  const coverRef = useRef(null)
  const stripRef = useRef(null)
  const swatchRef = useRef(null)
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(
    () =>
      startFirstRun({
        canvas: canvasRef.current,
        cover: coverRef.current,
        strip: stripRef.current,
        swatch: swatchRef.current,
        path,
        done: () => doneRef.current(),
      }),
    [path],
  )

  return (
    <div aria-hidden="true">
      <div ref={coverRef} className="loader-cover" />
      <ToolStrip stripRef={stripRef} swatchRef={swatchRef} />
      <canvas ref={canvasRef} className="loader-marks" />
    </div>
  )
}
