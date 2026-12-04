import { useCallback, useState } from 'react'
import { person } from '../data/index.js'
import { Notch } from './Notch.jsx'
import { Plan } from './Plan.jsx'
import { CvWindow } from './window/CvWindow.jsx'
import { preloadCv } from './window/cvImage.js'

const SOURCE = 'https://github.com/sakemyali/sakemyali.github.io'
const PIECES_LICENCE = 'https://creativecommons.org/licenses/by-sa/3.0/'
const CREDITS = `${SOURCE}/blob/main/CREDITS.md`

function scrollToTop() {
  window.scrollTo(0, 0)
}

function isPlainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

function openFrom(event, open) {
  if (!isPlainClick(event)) return
  event.preventDefault()
  open({ opener: event.currentTarget })
}

function profileLinks() {
  return (person.links || []).filter((link) => link.href !== person.cv)
}

export function Footer({ children }) {
  const links = profileLinks()
  const [cv, setCv] = useState(null)
  const closed = useCallback(() => setCv(null), [])
  return (
    <Plan as="footer" name="Footer" id="contact" className="wrap pt-24">
      <div data-part="Contact" className="flex flex-col items-center gap-5 text-center">
        <Notch href={`mailto:${person.email}`}>Get in touch</Notch>
        <a href={`mailto:${person.email}`} className="text-[15px] text-ink hover:underline">
          {person.email}
        </a>
        <ul className="label m-0 flex list-none flex-wrap justify-center gap-x-6 gap-y-2 p-0 text-ink">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noreferrer" className="hover:text-ink-soft">
                {link.label} ↗
              </a>
            </li>
          ))}
          {person.cv && (
            <li>
              <a href={person.cv} download onPointerEnter={preloadCv} onFocus={preloadCv} onClick={(event) => openFrom(event, setCv)} className="hover:text-ink-soft">
                CV (PDF)
              </a>
            </li>
          )}
        </ul>
      </div>
      {children}
      <div data-part="End line" className="label mt-16 flex flex-col gap-3 py-8 text-ink-faint sm:flex-row sm:items-center sm:justify-between">
        <span className="flex flex-wrap gap-x-6 gap-y-3">
          <span>
            © {new Date().getFullYear()} {person.name}
          </span>
          <span>
            Chess pieces adapted from{' '}
            <a href={CREDITS} target="_blank" rel="noreferrer" className="hover:text-ink">
              Cburnett
            </a>{' '}
            (Wikimedia Commons),{' '}
            <a href={PIECES_LICENCE} target="_blank" rel="noreferrer" className="hover:text-ink">
              CC BY-SA 3.0
            </a>
          </span>
        </span>
        <span className="flex gap-6">
          <a href={SOURCE} target="_blank" rel="noreferrer" className="hover:text-ink">
            Source of this page ↗
          </a>
          <button type="button" className="label cursor-pointer text-ink-faint hover:text-ink" onClick={scrollToTop}>
            Back to top ↑
          </button>
        </span>
      </div>
      <CvWindow request={cv} onClosed={closed} />
    </Plan>
  )
}
