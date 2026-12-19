import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { posts } from '../../src/data/index.js'
import Block from '../../src/pages/project/Blocks.jsx'
import { FIGURES } from '../../src/pages/writing/figures.js'

const KINDS = ['p', 'h', 'table', 'list', 'code', 'numbers', 'formula', 'margin']

describe('writing posts', () => {
  test('every block is a kind the article renders', () => {
    for (const post of posts) {
      for (const block of post.blocks) expect(KINDS).toContain(block.type)
    }
  })

  test('every table row has one cell per heading', () => {
    for (const post of posts) {
      for (const block of post.blocks.filter((b) => b.type === 'table')) {
        for (const row of block.rows) expect(row).toHaveLength(block.head.length)
      }
    }
  })

  test('a heading and a table render their text', () => {
    const heading = renderToString(createElement(Block, { block: { type: 'h', text: 'Limits' } }))
    expect(heading).toContain('<h2')
    expect(heading).toContain('Limits')
    const table = renderToString(createElement(Block, { block: { type: 'table', head: ['case', 'ratio'], rows: [['A', '1.24 [1.09, 1.41]']] } }))
    expect(table).toContain('<th scope="col"')
    expect(table).toContain('1.24 [1.09, 1.41]')
  })

  test('a named figure exists and renders with a label', () => {
    for (const post of posts.filter((p) => p.figure)) {
      const Figure = FIGURES[post.figure]
      expect(Figure).toBeTypeOf('function')
      expect(renderToString(createElement(Figure))).toMatch(/role="img" aria-label="[^"]+"/)
    }
  })
})
