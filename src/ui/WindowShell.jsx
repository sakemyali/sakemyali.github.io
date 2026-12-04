import { useLayoutEffect, useRef } from 'react'
import { Corners } from './window/Corners.jsx'
import { useSize } from './window/useSize.js'
import { WindowBar } from './window/WindowBar.jsx'
import { closeStage, createStage, disposeStage, finishStage, openStage } from './window/stage.js'

const SEAMS =
  'bg-fixed bg-[linear-gradient(90deg,var(--line)_1px,transparent_1px),linear-gradient(var(--line)_1px,transparent_1px)] bg-[length:9px_9px] [background-position:8px_var(--seam-y,8px)] p-[9px] md:p-9'

function cancelled(event, stage) {
  event.preventDefault()
  if (stage.current) closeStage(stage.current)
}

function closed(event, stage) {
  if (event.target === event.currentTarget && !event.currentTarget.open && stage.current) finishStage(stage.current)
}

function close(stage) {
  if (stage.current) closeStage(stage.current)
}

function escaped(event, stage) {
  if (event.key !== 'Escape') return
  event.preventDefault()
  close(stage)
}

function Body({ seams, children }) {
  if (!seams) return children
  return <div className="h-full bg-page max-md:p-3">{children}</div>
}

export function WindowShell({ request, transition, name, panelClassName = '', seams = false, aside, onClosed, children }) {
  const dialog = useRef(null)
  const canvas = useRef(null)
  const panel = useRef(null)
  const body = useRef(null)
  const column = useRef(null)
  const stage = useRef(null)
  const size = useSize(panel, Boolean(request))

  useLayoutEffect(() => {
    if (!request) return
    const parts = { dialog: dialog.current, canvas: canvas.current, panel: panel.current, body: body.current, column: column.current }
    const live = createStage({ ...parts, opener: request.opener, transition, label: name, onClosed })
    stage.current = live
    openStage(live)
    return () => {
      disposeStage(live)
      if (stage.current === live) stage.current = null
    }
  }, [request, transition, name, onClosed])

  return (
    <dialog
      ref={dialog}
      aria-label={name}
      onCancel={(event) => cancelled(event, stage)}
      onKeyDown={(event) => escaped(event, stage)}
      onClose={(event) => closed(event, stage)}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto overscroll-contain border-0 bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 h-full w-full" />
      <div className="relative flex min-h-full items-center justify-center md:p-14">
        <div className="flex min-h-dvh w-full flex-col md:min-h-0 md:w-auto md:flex-row md:items-end md:gap-6">
          <div ref={column} className={`flex min-w-0 flex-1 flex-col ${aside ? 'max-md:flex-none' : ''} ${panelClassName}`}>
            <WindowBar name={name} size={size} panel={panel} onClose={() => close(stage)} />
            <div ref={panel} className="relative flex-1">
              <Corners phone={seams} />
              <div ref={body} tabIndex={-1} data-window-part="content" className={`h-full outline-none ${seams ? SEAMS : ''}`}>
                <Body seams={seams}>{request && children}</Body>
              </div>
            </div>
          </div>
          {aside && (
            <div data-window-part="aside" className="sticky bottom-0 z-10 border-t border-line bg-page px-4 py-3 max-md:flex-1 md:bottom-14 md:border-0 md:bg-transparent md:p-0">
              {request && aside}
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
}
