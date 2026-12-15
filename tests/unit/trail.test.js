import { expect, test } from 'vitest'
import { TRAIL_KEY, readTrail, storeTrail } from '../../src/ui/useTrail.js'

function memoryStorage() {
  const values = new Map()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}

const broken = {
  getItem() {
    throw new Error('blocked')
  },
  setItem() {
    throw new Error('blocked')
  },
}

test('the trail starts on and remembers being turned off and on', () => {
  const storage = memoryStorage()
  expect(readTrail(storage)).toBe(true)
  expect(storeTrail(storage, false)).toBe(true)
  expect(storage.getItem(TRAIL_KEY)).toBe('off')
  expect(readTrail(storage)).toBe(false)
  storeTrail(storage, true)
  expect(readTrail(storage)).toBe(true)
})

test('storage that throws or is missing leaves the trail on without an error', () => {
  expect(readTrail(broken)).toBe(true)
  expect(storeTrail(broken, false)).toBe(false)
  expect(readTrail(null)).toBe(true)
  expect(storeTrail(null, false)).toBe(false)
})
