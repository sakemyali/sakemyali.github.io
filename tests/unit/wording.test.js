import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import * as data from '../../src/data/index.js'

const SRC = fileURLToPath(new URL('../../src/', import.meta.url))
const TEXT_FILE = /\.(js|jsx|mjs|css|html|json|md|svg|txt)$/

const PLACE = [
  /\b(I|I'm|I am|we|we're)\s+(live|living|based|located)\b/i,
  /\b(based|located|living|resides?)\s+in\b/i,
  /\btime\s?zone\b/i,
  /\b(JST|GMT|UTC|CET|CEST|BST|PST|PDT|EST|EDT)\b/,
]

const PLACE_KEY = /(^|[{,])\s*["']?(location|time_?zone)["']?\s*:/i

const AUTHORSHIP = [
  /\b(ChatGPT|Claude|Copilot|OpenAI|Gemini|Cursor AI|ponytail)\b/i,
  /\bAI[- ](assisted|generated|written|authored)\b/i,
  /\b(written|generated|drafted|authored)\s+(with|by|using)\s+(an?\s+)?(AI|LLM)/i,
]

function sourceFiles() {
  return readdirSync(SRC, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && TEXT_FILE.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
}

function sourceLines() {
  return sourceFiles().flatMap((file) =>
    readFileSync(file, 'utf8')
      .split('\n')
      .map((text, index) => ({ where: `src/${relative(SRC, file)}:${index + 1}`, text })),
  )
}

function linesMatching(patterns) {
  return sourceLines()
    .filter((line) => patterns.some((pattern) => pattern.test(line.text)))
    .map((line) => `${line.where}  ${line.text.trim()}`)
}

function keysOf(value) {
  if (!value || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([key, inner]) => [key, ...keysOf(inner)])
}

describe('wording across all of src', () => {
  test('the scan reads the source tree', () => {
    expect(sourceFiles().length).toBeGreaterThan(50)
  })

  test('no text says where the owner lives or their timezone', () => {
    expect(linesMatching(PLACE)).toEqual([])
  })

  test('no key is named location or timezone', () => {
    expect(linesMatching([PLACE_KEY])).toEqual([])
  })

  test('no data key is named location or timezone', () => {
    expect(keysOf(data).filter((key) => /^(location|time_?zone)$/i.test(key))).toEqual([])
  })

  test('no text credits an AI tool with authorship', () => {
    expect(linesMatching(AUTHORSHIP)).toEqual([])
  })
})
