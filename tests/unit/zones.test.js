import { describe, expect, test } from 'vitest'
import { HALF, PITCH } from '../../src/lab/engine/constants.js'
import { createGrid } from '../../src/lab/engine/grid.js'
import { stepTiles } from '../../src/lab/engine/step.js'
import { zoneOfY } from '../../src/lab/engine/zone.js'
import { ruleForZone } from '../../src/lab/zones.js'
import { escape, escapeBand } from '../../src/lab/zones/escape.js'
import { flood } from '../../src/lab/zones/flood.js'
import { ringShape, rowRules, ruleAt, startRing, touchTile } from '../../src/lab/zones/front.js'
import { light, lightLevel } from '../../src/lab/zones/light.js'
import { orderBook } from '../../src/lab/zones/orderBook.js'
import { paper } from '../../src/lab/zones/paper.js'
import { burstShape, monteCarlo, pathBurst } from '../../src/lab/zones/pathBurst.js'
import { pipes } from '../../src/lab/zones/pipes.js'
import { pulses } from '../../src/lab/zones/pulses.js'
import { steps } from '../../src/lab/zones/steps.js'
import { strip } from '../../src/lab/zones/strip.js'
import { typing } from '../../src/lab/zones/typing.js'

const COLS = 120
const ROWS = 90
const FRAME = 1 / 60
const RULES = { pathBurst, orderBook, pulses, steps, paper, strip, typing, pipes, light, escape, flood }

function makeGrid() {
  const grid = createGrid(false)
  Object.assign(grid, { cols: COLS, rows: ROWS, base: 0, tileCount: COLS * ROWS, width: COLS * PITCH, height: ROWS * PITCH })
  for (const field of ['rx', 'ry', 'heat', 'burn', 'keep']) grid[field] = new Float32Array(grid.tileCount)
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      grid.rx[row * COLS + col] = col * PITCH
      grid.ry[row * COLS + col] = row * PITCH
    }
  }
  return grid
}

function centre() {
  return { x: 60 * PITCH + HALF, y: 20 * PITCH + HALF }
}

function threeSections(row) {
  if (row < 30) return 'experience'
  return row < 60 ? 'education' : 'writing'
}

function sampleWave(charge = 0.6) {
  return { x: centre().x, y: centre().y, col: 60, row: 20, cols: COLS, charge }
}

function markMap(rule) {
  const wave = sampleWave()
  const map = []
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const dx = col * PITCH + HALF - wave.x
      const dy = row * PITCH + HALF - wave.y
      map.push(rule.mark(wave, col, row, dx, dy, Math.hypot(dx, dy)) > 0 ? 1 : 0)
    }
  }
  return map
}

function overlap(a, b) {
  let both = 0
  let either = 0
  for (let i = 0; i < a.length; i++) {
    both += a[i] && b[i]
    either += a[i] || b[i]
  }
  return either ? both / either : 1
}

const RECTS = [
  { name: 'topbar', top: 400, bottom: 460 },
  { name: 'hero', top: 0, bottom: 300 },
  { name: 'experience', top: 300, bottom: 700 },
  { name: 'education', top: 760, bottom: 900 },
]

describe('zoneOfY', () => {
  test('a point inside one section takes that section', () => {
    expect(zoneOfY(RECTS, 100)).toBe('hero')
    expect(zoneOfY(RECTS, 800)).toBe('education')
  })

  test('the thinner of two overlapping areas wins, as the top bar over a section', () => {
    expect(zoneOfY(RECTS, 430)).toBe('topbar')
    expect(zoneOfY(RECTS, 500)).toBe('experience')
  })

  test('a gap between two sections splits at its middle', () => {
    expect(zoneOfY(RECTS, 720)).toBe('experience')
    expect(zoneOfY(RECTS, 745)).toBe('education')
    expect(zoneOfY(RECTS, 950)).toBe('education')
    expect(zoneOfY([], 10)).toBeNull()
  })

  test('the top bar owns only its own box, so a gap under it goes to the next section', () => {
    const rects = [
      { name: 'topbar', top: 0, bottom: 60 },
      { name: 'contact', top: 600, bottom: 900 },
    ]
    expect(zoneOfY(rects, 30)).toBe('topbar')
    expect(zoneOfY(rects, 100)).toBe('contact')
  })
})

describe('rules per zone', () => {
  test('each section has its own rule and contact and unknown areas keep the flood', () => {
    expect(ruleForZone('experience')).toBe(pulses)
    expect(ruleForZone('education')).toBe(steps)
    expect(ruleForZone('writing')).toBe(paper)
    expect(ruleForZone('article')).toBe(paper)
    expect(ruleForZone('topbar')).toBe(strip)
    expect(ruleForZone('project-minirt')).toBe(light)
    expect(ruleForZone('project-fract-ol')).toBe(escape)
    expect(ruleForZone('project-options-pricing')).toBe(monteCarlo)
    expect(ruleForZone('hero')).toBe(pathBurst)
    expect(ruleForZone('contact')).toBe(flood)
    expect(ruleForZone(null)).toBe(flood)
  })

  test('every row gets the rule of the zone it sits in, also rows outside the window mapped at the press', () => {
    const grid = makeGrid()
    const rules = rowRules(grid, threeSections)
    expect(rules).toHaveLength(ROWS)
    const rects = [
      { name: 'experience', top: 0, bottom: 30 * PITCH },
      { name: 'writing', top: 30 * PITCH, bottom: 200 * PITCH },
      { name: 'contact', top: 200 * PITCH, bottom: 260 * PITCH },
    ]
    const wave = { base: 0, rules, rects }
    expect(ruleAt(wave, 29)).toBe(pulses)
    expect(ruleAt(wave, 30)).toBe(steps)
    expect(ruleAt(wave, 89)).toBe(paper)
    expect(ruleAt(wave, 95)).toBe(paper)
    expect(ruleAt(wave, 210)).toBe(flood)
    expect(ruleAt(wave, -5)).toBe(pulses)
  })

  test('the patterns the rules leave are unlike each other, and the flood keeps every cell', () => {
    const maps = Object.fromEntries(Object.entries(RULES).map(([name, rule]) => [name, markMap(rule)]))
    expect(maps.flood.every(Boolean)).toBe(true)
    const names = Object.keys(maps).filter((name) => name !== 'flood' && name !== 'pathBurst')
    for (let a = 0; a < names.length; a++) {
      for (let b = a + 1; b < names.length; b++) expect(overlap(maps[names[a]], maps[names[b]]), `${names[a]} and ${names[b]}`).toBeLessThan(0.6)
    }
  })

  test('education settles school by school, writing clears left to right, the top bar only shimmers', () => {
    const wave = sampleWave()
    const holds = [0, 7, 14].map((col) => steps.hold(wave, col, 10, 0.5) - 0.1)
    expect(holds[0]).toBeLessThan(holds[1])
    expect(holds[1]).toBeLessThan(holds[2])
    expect(paper.hold(wave, 10)).toBeLessThan(paper.hold(wave, 100))
    expect(strip.hold(wave, 4, 4)).toBeLessThan(0.25)
    expect(strip.peak).toBeLessThan(1)
  })

  test('light falls off with distance and escape bands put the set in the last band', () => {
    expect(lightLevel(0, 10)).toBeGreaterThan(lightLevel(10, 10))
    expect(lightLevel(10, 10)).toBeGreaterThan(lightLevel(30, 10))
    expect(escapeBand(28)).toBe(4)
    expect(escapeBand(4)).toBe(0)
    expect(escapeBand(5)).toBe(1)
  })
})

describe('touchTile', () => {
  function cellFor(grid, rule, col, g) {
    return { i: grid.at(col, 10), rule, col, row: 10, dx: 0, dy: 0, distance: 0, g }
  }

  test('a cell outside the pattern only glows with the passing front and holds nothing', () => {
    const grid = makeGrid()
    const wave = { ...sampleWave(), rowOf: new Int32Array(grid.tileCount).fill(-1), levels: new Float32Array(grid.tileCount).fill(-1), touched: new Uint8Array(grid.tileCount) }
    const cell = cellFor(grid, paper, 0, 0.8)
    cell.row = 1
    cell.i = grid.at(0, 1)
    touchTile(grid, wave, cell)
    expect(grid.heat[cell.i]).toBeCloseTo(0.8 * paper.glow)
    expect(grid.burn[cell.i]).toBe(0)
  })

  test('a cell in the pattern takes the front, then holds its level once the front has gone by', () => {
    const grid = makeGrid()
    const wave = { ...sampleWave(), rowOf: new Int32Array(grid.tileCount).fill(-1), levels: new Float32Array(grid.tileCount).fill(-1), touched: new Uint8Array(grid.tileCount) }
    const cell = cellFor(grid, flood, 5, 0.9)
    touchTile(grid, wave, cell)
    expect(grid.heat[cell.i]).toBeCloseTo(0.9)
    expect(grid.keep[cell.i]).toBeCloseTo(flood.mark())
    expect(grid.burn[cell.i]).toBeGreaterThan(0)
    cell.g = 0.1
    touchTile(grid, wave, cell)
    expect(grid.heat[cell.i]).toBeCloseTo(flood.mark())
  })
})

describe('one ring over three sections', () => {
  function pressAcross(charge = 0.7) {
    const grid = makeGrid()
    const rects = [
      { name: 'experience', top: 0, bottom: 30 * PITCH },
      { name: 'education', top: 30 * PITCH, bottom: 60 * PITCH },
      { name: 'writing', top: 60 * PITCH, bottom: 400 * PITCH },
    ]
    const wave = startRing(grid, centre(), charge, rects, rowRules(grid, threeSections))
    return { grid, wave }
  }

  function scrollBy(grid, rows) {
    const old = grid.base
    grid.base += rows
    for (let row = old + ROWS; row < grid.base + ROWS; row++) {
      const start = (row % ROWS) * COLS
      for (const field of ['heat', 'burn', 'keep']) grid[field].fill(0, start, start + COLS)
      for (let col = 0; col < COLS; col++) grid.ry[start + col] = row * PITCH
    }
  }

  test('rows that scroll in during a ring take their own rule and do not inherit the old row in their slot', () => {
    const { grid, wave } = pressAcross(1)
    for (let k = 0; k < 10; k++) stepTiles(grid, FRAME)
    scrollBy(grid, 30)
    let held = 0
    for (let t = 0; t < 1.5; t += FRAME) {
      stepTiles(grid, FRAME)
      for (let row = ROWS; row < ROWS + 30; row++) {
        for (let col = 0; col < COLS; col++) {
          const i = grid.at(col, row)
          if (grid.burn[i] <= 0) continue
          const dx = col * PITCH + HALF - wave.x
          const dy = row * PITCH + HALF - wave.y
          expect(paper.mark(wave, col, row, dx, dy, Math.hypot(dx, dy))).toBeGreaterThan(0)
          held++
        }
      }
    }
    expect(held).toBeGreaterThan(0)
  })

  test('the ring is one circle: at a given moment its front sits at the same radius on both sides of a section edge', () => {
    const { grid, wave } = pressAcross()
    const edge = 30 * PITCH - centre().y
    while (wave.age * wave.speed < edge + 2 * PITCH) stepTiles(grid, FRAME)
    const radius = wave.age * wave.speed
    const rowHeat = (row) => Math.max(...grid.heat.subarray(row * COLS, (row + 1) * COLS))
    expect(Math.abs(29 * PITCH + HALF - centre().y - radius)).toBeLessThan(wave.sigma * 2)
    expect(grid.heat[grid.at(60, 29)]).toBeGreaterThan(0.02)
    expect(grid.heat[grid.at(60, 30)]).toBeGreaterThan(0.02)
    expect(rowHeat(29)).toBeGreaterThan(0.3)
    expect(rowHeat(30)).toBeGreaterThan(0.3)
  })

  test('behind the front every held cell follows the rule of its own section', () => {
    const { grid, wave } = pressAcross()
    const held = { experience: 0, education: 0, writing: 0 }
    for (let t = 0; t < 1.2; t += FRAME) {
      stepTiles(grid, FRAME)
      for (let i = 0; i < grid.tileCount; i++) {
        if (grid.burn[i] <= 0) continue
        const row = Math.floor(i / COLS)
        const col = i % COLS
        const name = threeSections(row)
        const rule = ruleForZone(name)
        const dx = col * PITCH + HALF - wave.x
        const dy = row * PITCH + HALF - wave.y
        expect(rule.mark(wave, col, row, dx, dy, Math.hypot(dx, dy))).toBeGreaterThan(0)
        held[name]++
      }
    }
    expect(held.experience).toBeGreaterThan(0)
    expect(held.education).toBeGreaterThan(0)
    expect(held.writing).toBeGreaterThan(0)
  })

  test('a tap stays local and only a full charge reaches across the page', () => {
    const grid = makeGrid()
    const diagonal = Math.hypot(grid.width, grid.height)
    expect(ringShape(grid, 0).reach).toBeLessThanOrEqual(12 * PITCH)
    expect(ringShape(grid, 0.3).reach).toBeLessThan(diagonal / 4)
    expect(ringShape(grid, 1).reach).toBeCloseTo(diagonal)
  })

  test('the ring ends at its reach, a harder press reaches further, and everything clears', () => {
    expect(ringShape(makeGrid(), 1).reach).toBeGreaterThan(ringShape(makeGrid(), 0).reach)
    const { grid } = pressAcross(0)
    for (let t = 0; t < 6; t += FRAME) stepTiles(grid, FRAME)
    expect(grid.effects).toHaveLength(0)
    expect(grid.heat.every((heat) => heat === 0)).toBe(true)
  })

  test('a slow frame rate leaves the same cells held as a fast one', () => {
    function heldAfter(frame) {
      const { grid, wave } = pressAcross(0)
      for (let t = 0; t < 0.4; t += frame) grid.effects = grid.effects.filter((effect) => effect.step(grid, frame))
      return wave.touched
    }
    const fast = heldAfter(FRAME)
    const slow = heldAfter(0.05)
    const either = fast.reduce((count, touched, i) => count + (touched || slow[i] ? 1 : 0), 0)
    const both = fast.reduce((count, touched, i) => count + (touched && slow[i] ? 1 : 0), 0)
    expect(either).toBeGreaterThan(50)
    expect(both / either).toBeGreaterThan(0.97)
  })

  test('a resized grid ends the ring', () => {
    const { grid } = pressAcross()
    grid.tileCount = 10
    stepTiles(grid, FRAME)
    expect(grid.effects).toHaveLength(0)
  })
})

describe('the Monte Carlo burst on the options page', () => {
  const OWN_ROWS = 40

  function burstFrom(charge, isOwnRow = () => true) {
    const grid = makeGrid()
    const point = centre()
    const wave = { ...ringShape(grid, charge), x: point.x, y: point.y, charge }
    monteCarlo.spawn(grid, wave, isOwnRow)
    const lit = new Set()
    for (let t = 0; t < 1; t += FRAME) {
      const running = grid.effects
      grid.effects = running.filter((effect) => effect.step(grid, FRAME))
      grid.heat.forEach((heat, i) => heat === 1 && lit.add(i))
    }
    return { grid, wave, lit: [...lit] }
  }

  function distanceOf(grid, wave, i) {
    return Math.hypot(grid.rx[i] + HALF - wave.x, grid.ry[i] + HALF - wave.y)
  }

  test('a press in the options zone starts the paths beside the ring, and other zones start only the ring', () => {
    const options = makeGrid()
    startRing(options, centre(), 0.5, [], rowRules(options, () => 'project-options-pricing'))
    expect(options.effects).toHaveLength(2)
    const work = makeGrid()
    startRing(work, centre(), 0.5, [], rowRules(work, () => 'work'))
    expect(work.effects).toHaveLength(1)
  })

  test('paths walk outwards from the press and end once they are drawn', () => {
    const { grid, wave, lit } = burstFrom(1)
    const far = lit.filter((i) => distanceOf(grid, wave, i) > 20 * PITCH)
    expect(far.length).toBeGreaterThan(40)
    expect(grid.effects).toHaveLength(0)
  })

  test('a tap draws a few short paths and a full charge many long ones', () => {
    const tap = burstFrom(0)
    const full = burstFrom(1)
    expect(burstShape(tap.wave).count).toBeLessThan(burstShape(full.wave).count / 4)
    expect(Math.max(...tap.lit.map((i) => distanceOf(tap.grid, tap.wave, i)))).toBeLessThan(3 * tap.wave.reach)
    expect(Math.max(...full.lit.map((i) => distanceOf(full.grid, full.wave, i)))).toBeGreaterThan(3 * tap.wave.reach)
  })

  test('paths stay inside the rows of their own zone', () => {
    const { grid } = burstFrom(1, (row) => row < OWN_ROWS)
    const outside = grid.heat.subarray(OWN_ROWS * COLS)
    expect(outside.every((heat) => heat === 0)).toBe(true)
    expect(grid.heat.subarray(0, OWN_ROWS * COLS).some((heat) => heat > 0)).toBe(true)
  })
})
