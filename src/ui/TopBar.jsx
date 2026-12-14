import { Link, useLocation, useNavigate } from 'react-router-dom'
import { experience, posts, projects } from '../data/index.js'
import { Plan } from './Plan.jsx'
import { useTopbarReveal } from './useTopbarReveal.js'

function isWorkActive(pathname, hash) {
  if (pathname.startsWith('/project/')) return true
  return pathname === '/' && hash !== '#experience' && hash !== '#contact'
}

function navItems(pathname, hash) {
  return [
    { label: 'Home', to: '/' },
    { label: 'Work', to: '/#work', count: projects.length, active: isWorkActive(pathname, hash) },
    { label: 'Writing', to: '/writing', count: posts.length, active: pathname.startsWith('/writing') },
    { label: 'Experience', to: '/#experience', count: experience.length, active: pathname === '/' && hash === '#experience' },
    { label: 'Contact', to: { hash: '#contact' }, active: hash === '#contact' },
  ]
}

export function TopBar() {
  const { pathname, hash } = useLocation()
  const items = navItems(pathname, hash)
  const reveal = useTopbarReveal()
  const navigate = useNavigate()

  function goHome(event) {
    if (pathname !== '/') return
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const toTop = () => window.scrollTo({ top: 0, behavior: 'instant' })
    if (!hash) return toTop()
    navigate('/')
    requestAnimationFrame(toTop)
  }

  return (
    <Plan as="header" name="Top bar" data-topbar="" data-grid-zone="topbar" data-reveal={reveal === 'rest' ? undefined : reveal} className="topbar wrap flex justify-center py-5">
      <nav data-part="Menu" className="flex flex-wrap justify-center gap-x-6 gap-y-2 md:gap-8" aria-label="Main">
        {items.map((item, index) => (
          <Link
            key={item.label}
            to={item.to}
            onClick={item.label === 'Home' ? goHome : undefined}
            className="intro-nav label nav-link text-ink"
            style={{ '--n': index / (items.length - 1) }}
            aria-current={item.active ? 'page' : undefined}
          >
            {item.label}
            {item.count > 0 && <span className="ml-1 text-ink-faint">({item.count})</span>}
          </Link>
        ))}
      </nav>
    </Plan>
  )
}
