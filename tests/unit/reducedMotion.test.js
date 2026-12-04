import { describe, expect, test } from 'vitest'
import { applyReducedMotion } from '../../src/lab/engine/reducedMotion.js'

function movingEngine() {
  const instances = new WeakMap()
  return {
    raf: 1,
    dirty: false,
    press: { x: 10, y: 20 },
    trail: { x: 10, y: 20 },
    instances,
    grid: { reduced: false, effects: [{ step: () => true }], shake: 12 },
  }
}

describe('a live change of reduced motion', () => {
  test('turning it on stops the press, the trail, the waves and the shake', () => {
    const engine = movingEngine()
    applyReducedMotion(engine, true)
    expect(engine.grid.reduced).toBe(true)
    expect(engine.press).toBeNull()
    expect(engine.trail).toBeNull()
    expect(engine.grid.effects).toEqual([])
    expect(engine.grid.shake).toBe(0)
    expect(engine.dirty).toBe(true)
  })

  test('each switch starts the figures again from a fresh state', () => {
    const engine = movingEngine()
    const before = engine.instances
    applyReducedMotion(engine, true)
    const reducedInstances = engine.instances
    applyReducedMotion(engine, false)
    expect(reducedInstances).not.toBe(before)
    expect(engine.instances).not.toBe(reducedInstances)
    expect(engine.grid.reduced).toBe(false)
  })

  test('turning it off keeps a press that is already running', () => {
    const engine = movingEngine()
    engine.grid.reduced = true
    applyReducedMotion(engine, false)
    expect(engine.press).toEqual({ x: 10, y: 20 })
  })

  test('the same value again changes nothing', () => {
    const engine = movingEngine()
    applyReducedMotion(engine, false)
    expect(engine.dirty).toBe(false)
    expect(engine.press).not.toBeNull()
    expect(engine.grid.shake).toBe(12)
  })
})
