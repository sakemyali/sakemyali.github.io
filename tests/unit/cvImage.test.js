import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

const root = new URL('../../', import.meta.url)
const stamp = JSON.parse(readFileSync(new URL('scripts/cvImage.json', root), 'utf8'))

function hashOf(path) {
  return createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex')
}

describe('CV image', () => {
  test('was made from the current public/cv.pdf (run npm run cv:image after replacing the PDF)', () => {
    expect(hashOf('public/cv.pdf')).toBe(stamp.pdf)
  })

  test('exists at both sizes the CV window asks for', () => {
    for (const path of ['public/cv.avif', 'public/cv-816.avif']) expect(existsSync(new URL(path, root))).toBe(true)
  })
})
