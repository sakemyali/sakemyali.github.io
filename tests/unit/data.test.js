import { existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import * as data from '../../src/data/index.js'
import { Figure, preloadFigure } from '../../src/figures/index.jsx'

const { experience, person, posts, projects } = data

const ORDER = [
  'options-pricing',
  'layered-security-bench',
  'fyp',
  'ichack26',
  'japonette',
  'minishell',
]

const PLACE = [
  /\b(I|I'm|I am|we|we're)\s+(live|living|based|located)\b/i,
  /\b(based|located|living|resides?)\s+in\b/i,
  /\btime\s?zone\b/i,
  /\b(JST|GMT|UTC|CET|CEST|BST|PST|PDT|EST|EDT)\b/,
]

const AUTHORSHIP = [
  /\b(ChatGPT|Claude|Copilot|OpenAI|Gemini|Cursor AI)\b/i,
  /\bAI[- ](assisted|generated|written|authored)\b/i,
  /\b(written|generated|drafted|authored)\s+(with|by|using)\s+(an?\s+)?(AI|LLM)/i,
]

function strings(value) {
  if (typeof value === 'string') return [value]
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap(strings)
  }
  return []
}

function internalLinks(value, key = '') {
  if (typeof value === 'string') {
    const link = ['href', 'cv'].includes(key) && value.startsWith('/')
    return link ? [value] : []
  }
  if (!value || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([k, v]) => internalLinks(v, k))
}

const isMonth = (m) => Number.isInteger(m) && m >= 1 && m <= 12
const pad = (k) => String(k + 1).padStart(2, '0')
const unique = (list) => new Set(list).size === list.length
function inPublic(path) {
  return existsSync(new URL(`../../public${path}`, import.meta.url))
}

describe('projects', () => {
  test('six projects in the stated order, numbered in turn', () => {
    expect(projects.map((p) => p.slug)).toEqual(ORDER)
    expect(projects.map((p) => p.no)).toEqual(ORDER.map((_, k) => pad(k)))
  })

  test('slugs are unique', () => {
    expect(unique(projects.map((p) => p.slug))).toBe(true)
  })

  test('section anchors are unique within each project', () => {
    for (const p of projects) {
      expect(unique(p.sections.map((s) => s.id)), p.slug).toBe(true)
    }
  })

  test.each(ORDER)('%s has a figure loader', async (slug) => {
    await preloadFigure(slug)
    const html = renderToString(createElement(Figure, { slug, size: 'row' }))
    expect(html).not.toBe('')
  })

  test('an unknown slug has no figure', () => {
    const html = renderToString(createElement(Figure, { slug: 'no-such' }))
    expect(html).toBe('')
  })
})

describe('posts and experience', () => {
  test('post slugs are unique and numbered in turn', () => {
    expect(unique(posts.map((p) => p.slug))).toBe(true)
    expect(posts.map((p) => p.no)).toEqual(posts.map((_, k) => pad(k)))
  })

  test('experience months fall within 1..12', () => {
    for (const job of experience) {
      expect(job.months.length, job.company).toBeGreaterThan(0)
      for (const { year, from, to } of job.months) {
        expect(Number.isInteger(year), job.company).toBe(true)
        expect(isMonth(from), job.company).toBe(true)
        expect(to === null || (isMonth(to) && to >= from), job.company)
          .toBe(true)
      }
    }
  })
})

describe('links and wording', () => {
  test('every internal link target exists', () => {
    const links = internalLinks(data)
    expect(links).toContain(person.cv)
    expect(links.filter((link) => !inPublic(link))).toEqual([])
  })

  test('no text says where the owner lives or their timezone', () => {
    const found = strings(data).filter((s) => PLACE.some((r) => r.test(s)))
    expect(found).toEqual([])
  })

  test('no text credits an AI tool with authorship', () => {
    const found = strings(data).filter((s) =>
      AUTHORSHIP.some((r) => r.test(s)),
    )
    expect(found).toEqual([])
  })
})
