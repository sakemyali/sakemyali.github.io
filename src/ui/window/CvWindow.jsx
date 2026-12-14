import { useRef, useState } from 'react'
import { WindowShell } from '../WindowShell.jsx'
import { CvActions } from './CvActions.jsx'
import { CV_SIZES, CV_SOURCES } from './cvImage.js'
import { toolsTransition } from './transitions/tools.js'
import { useEdges } from './useEdges.js'

const LOOK = {
  fit: 'block h-auto w-full md:h-[calc(100dvh-148px)] md:max-h-[1056px] md:min-h-[480px] md:w-auto',
  actual: 'block h-auto w-[816px] max-w-none',
}

const FADE = 'pointer-events-none absolute inset-y-0 w-12 from-page to-transparent transition-opacity duration-300 motion-reduce:transition-none'
const SIDE = { start: 'left-0 bg-linear-to-r', end: 'right-0 bg-linear-to-l' }

function Fade({ side, on }) {
  return <span aria-hidden="true" className={`${FADE} ${SIDE[side]} ${on ? 'opacity-100' : 'opacity-0'}`} />
}

function CvPage({ view }) {
  const scroller = useRef(null)
  const edges = useEdges(scroller)
  return (
    <div className="relative">
      <div ref={scroller} className="overflow-x-auto">
        <img
          src="/cv.avif"
          srcSet={CV_SOURCES}
          sizes={CV_SIZES[view]}
          alt="Page one of the CV as an image, with the same text as the PDF"
          width={1632}
          height={2112}
          className={LOOK[view]}
          data-window-size
        />
      </div>
      <Fade side="start" on={edges.start} />
      <Fade side="end" on={edges.end} />
    </div>
  )
}

export function CvWindow({ request, onClosed }) {
  const [view, setView] = useState('fit')
  return (
    <WindowShell request={request} transition={toolsTransition} name="cv.pdf" aside={<CvActions view={view} onView={setView} />} onClosed={onClosed}>
      <CvPage view={view} />
    </WindowShell>
  )
}
