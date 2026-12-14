import { useCallback, useState } from 'react'
import { person } from '../../data/index.js'
import { CvWindow } from './CvWindow.jsx'
import { preloadCv } from './cvImage.js'

function isPlainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

function openFrom(event, open) {
  if (!isPlainClick(event)) return
  event.preventDefault()
  open({ opener: event.currentTarget })
}

export function useCvWindow() {
  const [cv, setCv] = useState(null)
  const closed = useCallback(() => setCv(null), [])
  const linkProps = {
    href: person.cv,
    download: true,
    onPointerEnter: preloadCv,
    onFocus: preloadCv,
    onClick: (event) => openFrom(event, setCv),
  }
  return { linkProps, cvWindow: <CvWindow request={cv} onClosed={closed} /> }
}
