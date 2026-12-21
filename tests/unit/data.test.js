import { existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import * as data from '../../src/data/index.js'
import { Figure, preloadFigure } from '../../src/figures/index.jsx'

const { experience, person, posts, projects } = data

const ORDER = [
  'options-pricing',
  'minirt',
  'fract-ol',
  'minishell',
  'japonette',
  'nn-verify',
]

const WITH_FIGURE = ORDER.filter((slug) => slug !== 'nn-verify')

const SUSPENDED_BOUNDARY = /<!--\$[!?]-->/
const BOUNDARY_MARKERS = /<!--\/?\$-->/g

function internalLinks(value, key = '') {
  if (typeof value === 'string') {
    const link = ['href', 'cv'].includes(key) && value.startsWith('/')
    return link ? [value] : []
  }
  if (!value || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([k, v]) => internalLinks(v, k))
}

function isMonth(month) {
  return Number.isInteger(month) && month >= 1 && month <= 12
}

function numbered(index) {
  return String(index + 1).padStart(2, '0')
}

function unique(list) {
  return new Set(list).size === list.length
}

function inPublic(path) {
  return existsSync(new URL(`../../public${path}`, import.meta.url))
}

function renderFigure(slug) {
  return renderToString(createElement(Figure, { slug, size: 'row' }))
}

function figureMarkup(html) {
  return html.replace(BOUNDARY_MARKERS, '')
}

describe('projects', () => {
  test('six projects in the stated order, numbered in turn', () => {
    expect(projects.map((p) => p.slug)).toEqual(ORDER)
    expect(projects.map((p) => p.no)).toEqual(ORDER.map((_, k) => numbered(k)))
  })

  test('slugs are unique', () => {
    expect(unique(projects.map((p) => p.slug))).toBe(true)
  })

  test('section anchors are unique within each project', () => {
    for (const p of projects) {
      expect(unique(p.sections.map((s) => s.id)), p.slug).toBe(true)
    }
  })

  test.each(WITH_FIGURE)('%s has a figure that loads and renders', async (slug) => {
    await preloadFigure(slug)
    const html = renderFigure(slug)
    expect(html).not.toMatch(SUSPENDED_BOUNDARY)
    expect(figureMarkup(html)).not.toBe('')
  })

  test('an unknown slug has no figure', () => {
    expect(renderFigure('no-such')).toBe('')
  })
})

describe('posts and experience', () => {
  test('post slugs are unique and numbered in turn', () => {
    expect(unique(posts.map((p) => p.slug))).toBe(true)
    expect(posts.map((p) => p.no)).toEqual(posts.map((_, k) => numbered(k)))
  })

  test('experience months fall within 1..12', () => {
    for (const job of experience) {
      expect(job.months.length, job.company).toBeGreaterThan(0)
      for (const { year, from, to } of job.months) {
        expect(Number.isInteger(year), job.company).toBe(true)
        expect(isMonth(from), job.company).toBe(true)
        expect(to === null || (isMonth(to) && to >= from), job.company).toBe(true)
      }
    }
  })
})

describe('links', () => {
  test('every internal link target exists', () => {
    const links = internalLinks(data)
    expect(links).toContain(person.cv)
    expect(links.filter((link) => !inPublic(link))).toEqual([])
  })
})
