import { describe, expect, test } from 'vitest'
import { START_WIRE, trace } from '../../src/figures/terminal/trace.js'
import { CLUSTERS, dayBars, occupancy, seatOf, seatsOf } from '../../src/figures/terminal/cluster.js'
import { demoRuns, runCommand, START_VIEW, viewAfter } from '../../src/figures/terminal/picture.js'
import { BLOCK_TOP, EXPRESS_ROW, hopPath, loopAt, packetAt, planTrip, stripLayout, TICK_MS, TRACK_ROW } from '../../src/figures/terminal/strip.js'
import { campusLayout, mainArea, mapLayout, seatAt } from '../../src/figures/terminal/areas.js'

function hops(steps) {
  return steps.map((step) => `${step.from}>${step.to}`)
}

function run(command, wire = START_WIRE, view = START_VIEW) {
  return runCommand(view, wire, command)
}

const REFRESH = ['cli>worker', 'worker>api', 'api>worker', 'worker>cli']

describe('request underneath', () => {
  test('me goes straight to the 42 API with the bearer token', () => {
    const { run: trip } = run('me')
    expect(hops(trip.steps)).toEqual(['cli>api', 'api>cli'])
    expect(trip.steps[0].label).toContain('Bearer')
    expect(trip.note).toBe('1 request to /v2/me')
  })

  test('the campus list misses the cache once, then hits it', () => {
    const first = run('cluster c1')
    expect(first.run.steps.filter((step) => step.path).map((step) => step.path)).toEqual(['/v2/campus', '/v2/campus/…/locations'])
    expect(first.wire.campusCached).toBe(true)
    const second = run('friends', first.wire)
    expect(second.run.steps[0].kind).toBe('hit')
    expect(second.run.note).toBe('cached campus list, 1 request to /v2/campus/…/locations')
  })

  test('login goes through the browser and the Worker and back to localhost', () => {
    const { run: trip } = run('login')
    expect(hops(trip.steps)).toEqual(['cli>worker', 'worker>cli', 'cli>cli', 'cli>browser', 'browser>api', 'api>browser', 'browser>worker', 'worker>api', 'api>worker', 'worker>browser', 'browser>cli', 'cli>cli'])
    expect(trip.line).toBe('✓ logged in as mosakura')
  })

  test('the secret only travels from the Worker', () => {
    const steps = [...trace('login', START_WIRE).steps, ...trace('me', { ...START_WIRE, rejectToken: true }).steps]
    expect(steps.filter((step) => step.kind === 'secret').map((step) => step.from)).toEqual(['worker', 'worker'])
  })

  test('a 401 expires the token, refreshes through the Worker and goes again', () => {
    const { run: trip, wire } = run('me', { ...START_WIRE, rejectToken: true })
    expect(hops(trip.steps)).toEqual(['cli>api', 'api>cli', 'cli>cli', ...REFRESH, 'cli>api', 'api>cli'])
    expect(trip.line).toBe('mosakura · c1r2p3')
    expect(wire).toMatchObject({ rejectToken: false, tokenStale: false })
  })

  test('a 429 waits for Retry-After, then one retry', () => {
    const { run: trip, wire } = run('me', { ...START_WIRE, rateLimit: true })
    expect(trip.steps.map((step) => step.kind)).toEqual(['token', 'error', 'wait', 'token', 'plain'])
    expect(wire.rateLimit).toBe(false)
  })

  test('a 429 then a 401 spends the retry, so the call fails and the picture stays', () => {
    const failed = run('logtime', { ...START_WIRE, rateLimit: true, rejectToken: true })
    expect(failed.run.line).toMatch(/^error: 401 Unauthorized/)
    expect(failed.run.to).toBe(START_VIEW)
    expect(failed.wire).toMatchObject({ tokenStale: false, rejectToken: true })
    const next = run('logtime', failed.wire)
    expect(hops(next.run.steps)).toEqual(['cli>api', 'api>cli', 'cli>cli', ...REFRESH, 'cli>api', 'api>cli'])
    expect(next.run.to.kind).toBe('logtime')
  })
})

describe('what the picture shows', () => {
  test('commands switch the view', () => {
    expect(viewAfter(START_VIEW, 'cluster c2')).toEqual({ kind: 'map', cluster: 'c2', focus: null })
    expect(viewAfter({ kind: 'map', cluster: 'c2', focus: null }, 'friends')).toEqual({ kind: 'map', cluster: 'c2', focus: 'friends' })
    expect(viewAfter({ kind: 'campus' }, 'friends').cluster).toBe('c1')
    expect(viewAfter({ kind: 'campus' }, 'me')).toEqual({ kind: 'map', cluster: 'c1', focus: 'me' })
    expect(viewAfter(START_VIEW, 'logtime')).toEqual({ kind: 'logtime' })
    expect(viewAfter({ kind: 'campus' }, 'login')).toEqual({ kind: 'campus' })
  })

  test('seats carry hosts, and only mosakura and the friends carry a login', () => {
    const seats = seatsOf('c1')
    expect(seats).toHaveLength(CLUSTERS.c1.rows * CLUSTERS.c1.posts)
    expect(seats.find((seat) => seat.host === 'c1r2p3')).toMatchObject({ login: 'mosakura', state: 'you' })
    expect(seats.find((seat) => seat.host === 'c1r3p2')).toMatchObject({ login: 'fictional-rook', state: 'friend' })
    expect(seatsOf('c2').find((seat) => seat.host === 'c2r4p7').state).toBe('friend')
    expect(new Set(Object.keys(CLUSTERS).flatMap((name) => seatsOf(name)).map((seat) => seat.login).filter(Boolean))).toEqual(new Set(['mosakura', 'fictional-rook', 'fictional-fern']))
    expect(seatsOf('c1')).toEqual(seats)
  })

  test('occupancy counts the lit seats', () => {
    const { taken, total } = occupancy('c3')
    expect(total).toBe(40)
    expect(taken).toBe(seatsOf('c3').filter((seat) => seat.state !== 'empty').length)
    expect(seatOf('mosakura')).toMatchObject({ cluster: 'c1', row: 2, post: 3 })
  })

  test('logtime bars are stable and one per day', () => {
    expect(dayBars('mosakura')).toHaveLength(14)
    expect(dayBars('mosakura')).toEqual(dayBars('mosakura'))
    expect(dayBars('mosakura').every((bar) => bar.hours >= 0 && bar.hours <= 10)).toBe(true)
  })

  test('the map fits its area and a cell finds the seat under it', () => {
    for (const [cols, rows] of [[112, 44], [43, 40], [30, 25]]) {
      const area = mainArea(cols, rows)
      const map = mapLayout(area, 'c1')
      expect(map.left).toBeGreaterThanOrEqual(area.col)
      expect(map.left + map.width).toBeLessThanOrEqual(area.col + area.cols)
      expect(map.top + map.height).toBeLessThanOrEqual(area.row + area.rows)
      const mine = map.seats.find((seat) => seat.login === 'mosakura')
      expect(seatAt(map, mine.col, mine.top)).toBe(mine)
      expect(seatAt(map, mine.col + mine.size, mine.top)).not.toBe(mine)
    }
  })

  test('the campus view lays clusters across when they fit and stacks them on a phone', () => {
    const wide = campusLayout(mainArea(112, 44))
    expect(new Set(wide.map((place) => place.row)).size).toBe(1)
    const narrow = campusLayout(mainArea(43, 40))
    expect(new Set(narrow.map((place) => place.row)).size).toBe(3)
    expect(narrow.every((place) => place.col + place.posts * place.scale <= 42)).toBe(true)
  })
})

describe('packet in the strip', () => {
  const strip = stripLayout(112)

  test('blocks sit in lane order inside the strip', () => {
    const cols = ['cli', 'browser', 'worker', 'api'].map((lane) => strip.blocks[lane].col)
    expect(cols).toEqual([...cols].sort((a, b) => a - b))
    expect(strip.blocks.api.col + strip.width).toBeLessThanOrEqual(112)
  })

  test('a hop rises to a rail, runs along it and drops into the other block', () => {
    const path = hopPath(strip, 'api', 'cli')
    expect(path[0]).toEqual([strip.blocks.api.centre, BLOCK_TOP - 1])
    expect(path.at(-1)).toEqual([strip.blocks.cli.centre, BLOCK_TOP - 1])
    const across = path.filter(([col]) => col !== strip.blocks.api.centre && col !== strip.blocks.cli.centre)
    expect(across.every(([, row]) => row === EXPRESS_ROW)).toBe(true)
    const near = hopPath(strip, 'cli', 'browser').filter(([col]) => col !== strip.blocks.cli.centre && col !== strip.blocks.browser.centre)
    expect(near.every(([, row]) => row === TRACK_ROW)).toBe(true)
    for (let index = 1; index < path.length; index += 1) {
      expect(Math.abs(path[index][0] - path[index - 1][0]) + Math.abs(path[index][1] - path[index - 1][1])).toBe(1)
    }
    expect(hopPath(strip, 'cli', 'cli')).toEqual([])
  })

  test('the packet moves in whole cells, ends at the target and then the trip is over', () => {
    const plan = planTrip(strip, trace('me', START_WIRE).steps)
    const out = plan.segments[0]
    expect(packetAt(plan, 0).head).toEqual(out.path[0])
    expect(packetAt(plan, out.ticks - 1).head).toEqual(out.path.at(-1))
    expect(packetAt(plan, out.ticks).step.from).toBe('api')
    expect(packetAt(plan, plan.total)).toBeNull()
  })

  test('a local step holds the packet in its block and a wait holds it longer', () => {
    const plan = planTrip(strip, trace('me', { ...START_WIRE, rateLimit: true }).steps)
    const wait = plan.segments[2]
    expect(wait.step.kind).toBe('wait')
    expect(packetAt(plan, wait.start).local).toBe(true)
    expect(wait.ticks).toBeGreaterThan(planTrip(strip, trace('login', START_WIRE).steps).segments[0].ticks)
  })

  test('a plain call lands in about a second and the long trips stay under six', () => {
    for (const cols of [112, 58]) {
      const lane = stripLayout(cols)
      const seconds = (command, wire = START_WIRE) => (planTrip(lane, trace(command, wire).steps).total * TICK_MS) / 1000
      expect(seconds('me')).toBeLessThan(1.6)
      expect(seconds('friends', { ...START_WIRE, campusCached: true })).toBeLessThan(1.6)
      expect(seconds('login')).toBeLessThan(6)
      expect(seconds('cluster c1', { ...START_WIRE, rejectToken: true })).toBeLessThan(6)
      expect(seconds('me', { ...START_WIRE, rateLimit: true })).toBeLessThan(4)
    }
  })

  test('the small loop walks through every demo command and wraps', () => {
    const plans = demoRuns().map((demo) => planTrip(strip, demo.steps))
    const firstLength = loopAt(plans, 0)
    expect(firstLength).toEqual({ index: 0, tick: 0 })
    const seen = new Set()
    for (let tick = 0; tick < 5000; tick += 7) seen.add(loopAt(plans, tick).index)
    expect(seen.size).toBe(plans.length)
    expect(demoRuns().map((demo) => demo.command)).toEqual(['cluster c1', 'friends', 'me', 'campus', 'logtime'])
  })
})
