import { describe, expect, test, vi } from 'vitest'
import {
  morphKey,
  morphName,
  ownKey,
  setMorphKey,
  subscribeMorph,
} from '../../src/lib/morph.js'

describe('ownKey', () => {
  test.each([
    ['/project/fract-ol', 'project-fract-ol'],
    ['/project/fract-ol/', 'project-fract-ol'],
    ['/writing/timing-a-layer', 'post-timing-a-layer'],
    ['/writing/timing-a-layer/', 'post-timing-a-layer'],
  ])('%s gives %s', (path, key) => {
    expect(ownKey(path)).toBe(key)
  })

  test.each(['/', '/writing', '/project', '/project/a/b', '/lab', '/x'])(
    '%s has no key',
    (path) => {
      expect(ownKey(path)).toBeNull()
    },
  )
})

describe('morphName', () => {
  test('keeps safe characters', () => {
    expect(morphName('project-fract-ol_2')).toBe('m-project-fract-ol_2')
  })

  test('replaces anything a view transition name cannot hold', () => {
    expect(morphName('post-a.b c/d')).toBe('m-post-a-b-c-d')
  })

  test('accepts non-string keys', () => {
    expect(morphName(null)).toBe('m-null')
  })
})

describe('morph key store', () => {
  test('notifies on change only and stops after unsubscribe', () => {
    const heard = vi.fn()
    const stop = subscribeMorph(heard)
    setMorphKey('project-a')
    setMorphKey('project-a')
    expect(morphKey()).toBe('project-a')
    expect(heard).toHaveBeenCalledTimes(1)
    stop()
    setMorphKey('project-b')
    expect(morphKey()).toBe('project-b')
    expect(heard).toHaveBeenCalledTimes(1)
  })
})
