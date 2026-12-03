import { person } from '../data/index.js'
import { Notch } from './Notch.jsx'
import { Plan } from './Plan.jsx'

const SOURCE = 'https://github.com/sakemyali/sakemyali.github.io'

export function Footer({ children }) {
  const links = (person.links || []).filter((l) => l.href !== person.cv)
  return (
    <Plan as="footer" name="Footer" id="contact" className="wrap pt-24">
      <div data-part="Contact" className="flex flex-col items-center gap-5 text-center">
        <Notch href={`mailto:${person.email}`}>Get in touch</Notch>
        <a href={`mailto:${person.email}`} className="text-[15px] text-ink hover:underline">
          {person.email}
        </a>
        <ul className="label m-0 flex list-none flex-wrap justify-center gap-x-6 gap-y-2 p-0 text-ink">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noreferrer" className="hover:text-ink-soft">
                {l.label} ↗
              </a>
            </li>
          ))}
          {person.cv && (
            <li>
              <a href={person.cv} download className="hover:text-ink-soft">
                CV (PDF) ↓
              </a>
            </li>
          )}
        </ul>
      </div>
      {children}
      <div data-part="End line" className="label mt-16 flex flex-col gap-3 py-8 text-ink-faint sm:flex-row sm:items-center sm:justify-between">
        <span>
          © {new Date().getFullYear()} {person.name}
        </span>
        <span className="flex gap-6">
          <a href={SOURCE} target="_blank" rel="noreferrer" className="hover:text-ink">
            Source of this page ↗
          </a>
          <button type="button" className="label cursor-pointer text-ink-faint hover:text-ink" onClick={() => window.scrollTo(0, 0)}>
            Back to top ↑
          </button>
        </span>
      </div>
    </Plan>
  )
}
