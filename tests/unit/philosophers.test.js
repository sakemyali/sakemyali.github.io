import { describe, expect, test } from 'vitest'
import { clockAt, deathOf, forksOf, RUNS, SEATS, SLOWDOWN, tableAt } from '../../src/figures/philosophers/replay.js'

const EAT_MS = 200
const named = RUNS.map((run) => [`${run.strategy} ${run.timeToDie}`, run])
const [died, survived] = [RUNS.filter(deathOf), RUNS.filter((run) => !deathOf(run))]

function everyMoment(run) {
  return Array.from({ length: run.end + 1 }, (_, clock) => tableAt(run, clock))
}

describe('logged philosophers runs', () => {
  test('the four runs end the way their setting did in the study', () => {
    expect(RUNS.map((run) => [run.strategy, run.timeToDie, run.survived, run.runs, deathOf(run)])).toEqual([
      ['scheduled', 500, 0, 10, { ms: 800, id: 5 }],
      ['scheduled', 505, 10, 10, null],
      ['ordered', 600, 0, 10, { ms: 600, id: 5 }],
      ['ordered', 610, 10, 10, null],
    ])
  })

  test.each(named)('%s: a philosopher holds both forks for as long as it eats, and no longer', (_, run) => {
    for (const { seats, forks } of everyMoment(run)) {
      seats.forEach((seat, index) => {
        const held = forksOf(index).filter((fork) => forks[fork] === index).length
        expect(held).toBe(seat.state === 'eating' ? 2 : 0)
      })
    }
  })

  test.each(named)('%s: neighbours start their meals at least one meal apart', (_, run) => {
    const meals = run.events.filter(([, kind]) => kind === 'eat')
    for (const [ms, , id] of meals) {
      const beside = meals.filter(([, , other]) => other === (id % SEATS) + 1)
      for (const [other] of beside) expect(Math.abs(other - ms)).toBeGreaterThanOrEqual(EAT_MS)
    }
  })

  test('no ring is full before the last frame of a death, where the one who dies has a full one', () => {
    for (const run of died) {
      const { seats } = tableAt(run, run.end)
      expect(seats[deathOf(run).id - 1]).toMatchObject({ state: 'died', hunger: 1 })
      expect(seats.filter((seat) => seat.state === 'died')).toHaveLength(1)
      expect(tableAt(run, run.end - 1).seats.every((seat) => seat.hunger < 1)).toBe(true)
    }
    for (const run of survived) expect(everyMoment(run).every(({ seats }) => seats.every((seat) => seat.hunger < 1))).toBe(true)
  })

  test('a death stops the clock and a surviving run starts again', () => {
    for (const run of died) expect(clockAt(run, 10 * run.end * SLOWDOWN)).toBe(run.end)
    for (const run of survived) expect(clockAt(run, (run.end + 7) * SLOWDOWN)).toBe(7)
  })
})
