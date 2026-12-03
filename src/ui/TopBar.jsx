import { Link, useLocation } from 'react-router-dom'
import { experience, person, posts, projects } from '../data/index.js'
import { Plan } from './Plan.jsx'

export function TopBar() {
  const { pathname, hash } = useLocation()

  const items = [
    { label: 'Work', to: '/#work', count: projects.length, active: (pathname === '/' && hash !== '#experience' && hash !== '#contact') || pathname.startsWith('/project/') },
    { label: 'Writing', to: '/writing', count: posts.length, active: pathname.startsWith('/writing') },
    { label: 'Experience', to: '/#experience', count: experience.length, active: pathname === '/' && hash === '#experience' },
    { label: 'Contact', to: { hash: '#contact' }, active: hash === '#contact' },
  ]

  return (
    <Plan as="header" name="Top bar" data-topbar="" className="topbar wrap flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between">
      <Link to="/" data-part="Name" className="intro-name label text-ink">
        {person.name}
      </Link>
      <nav data-part="Menu" className="flex flex-wrap gap-x-6 gap-y-2 md:gap-8" aria-label="Main">
        {items.map((item, n) => (
          <Link
            key={item.label}
            to={item.to}
            className="intro-nav label nav-link text-ink"
            style={{ '--n': n / (items.length - 1) }}
            aria-current={item.active ? 'page' : undefined}
          >
            {item.label}
            {item.count != null && <span className="ml-1 text-ink-faint">({item.count})</span>}
          </Link>
        ))}
      </nav>
    </Plan>
  )
}
