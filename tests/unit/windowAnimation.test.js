import { afterEach, expect, test, vi } from 'vitest'
import { animate } from '../../src/ui/window/animation.js'

function frameClock() {
  const frames = new Map()
  let handle = 0
  let now = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    frames.set(++handle, callback)
    return handle
  })
  vi.stubGlobal('cancelAnimationFrame', (id) => frames.delete(id))
  function tick(time) {
    now = time
    const callbacks = [...frames.values()]
    frames.clear()
    callbacks.forEach((callback) => callback(time))
  }
  return { frames, tick }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('closing partway through reuses the drawn timeline and settles the opening immediately', async () => {
  const clock = frameClock()
  const drawn = []
  const opening = animate((time) => drawn.push(time), 0, 1)
  clock.tick(250)
  const closing = opening.reverse()
  await opening.finished
  clock.tick(375)
  clock.tick(500)
  await closing.finished
  expect(drawn).toEqual([0.25, 0.125, 0])
  expect(clock.frames.size).toBe(0)
})

test('closing before the first frame settles both directions without drawing', async () => {
  const clock = frameClock()
  const draw = vi.fn()
  const opening = animate(draw, 0, 1)
  const closing = opening.reverse()
  await Promise.all([opening.finished, closing.finished])
  expect(draw).not.toHaveBeenCalled()
  expect(clock.frames.size).toBe(0)
})

test('disposing a pending frame settles its promise and removes the callback', async () => {
  const clock = frameClock()
  const draw = vi.fn()
  const opening = animate(draw, 0, 1)
  clock.tick(250)
  opening.cancel()
  await opening.finished
  clock.tick(1000)
  expect(draw.mock.calls).toEqual([[0.25]])
})

test('a throwing frame rejects its promise and schedules no more frames', async () => {
  const clock = frameClock()
  const error = new Error('drawing failed')
  const opening = animate(() => { throw error }, 0, 1)
  clock.tick(250)
  await expect(opening.finished).rejects.toBe(error)
  expect(clock.frames.size).toBe(0)
})
