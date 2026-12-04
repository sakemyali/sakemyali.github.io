import { describe, expect, test } from 'vitest'
import { PITCH } from '../../src/lab/engine/constants.js'
import { meetingDistance } from '../../src/lab/idle/ball.js'
import { BEAD, mirroredCol, runsOf, snap } from '../../src/lab/idle/beads.js'
import { AUTO_CHARGE } from '../../src/lab/idle/levels.js'
import { planRun, stepRun } from '../../src/lab/idle/place.js'
import { FLASH_BEADS, ringBeads } from '../../src/lab/idle/shapes.js'
import { BODY_LEFT, BODY_WIDTH, PALM_POINT, SPRITE_HEIGHT, SPRITE_WIDTH } from '../../src/lab/idle/sprites.js'
import { recoilOf, stepThrow } from '../../src/lab/idle/throw.js'
import { chargeRadius } from '../../src/lab/zones/charge.js'

const FRAME_SECONDS = 1 / 60
const RUN_FRAME_LIMIT = 600
const THROW_STEP = 1 / 240
const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 600, height: 900 },
]
const NARROW = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 480, height: 800 },
]
const MOBILE_MIDDLE = { width: 390, height: 844, pointer: { x: 195, y: 420 } }
const NO_ROOM = { width: 320, height: 640, pointer: { x: 160, y: 320 } }
const MOST_REACH = 260
const SCROLL_TOP = 1200
const SCROLL_TOPS = [SCROLL_TOP, 1201, 1202]
const CHARGES = [0, 0.05, 0.2, 0.35, 0.6, 1]

function engineAt(viewport, pointer, top = SCROLL_TOP) {
  return { grid: { width: viewport.width, height: viewport.height, view: { top } }, pointer }
}

function pointersIn(viewport) {
  const points = []
  for (let x = 1; x < viewport.width; x += 13) {
    for (let y = 1; y < viewport.height; y += 53) points.push({ x, y })
  }
  return points
}

function palmX(run) {
  const col = run.facing > 0 ? PALM_POINT.col : SPRITE_WIDTH - PALM_POINT.col
  return run.stopX + col * BEAD
}

function bodySpan(run) {
  const left = run.facing > 0 ? BODY_LEFT : SPRITE_WIDTH - BODY_LEFT - BODY_WIDTH
  return { left: run.stopX + left * BEAD, right: run.stopX + (left + BODY_WIDTH) * BEAD }
}

function plansIn(viewport, top = SCROLL_TOP) {
  return pointersIn(viewport).map((pointer) => ({ pointer, run: planRun(engineAt(viewport, pointer, top), 0) }))
}

function expectStandsInside(run, viewport, top) {
  const body = bodySpan(run)
  expect(body.left).toBeGreaterThanOrEqual(0)
  expect(body.right).toBeLessThanOrEqual(viewport.width)
  expect(run.y).toBeGreaterThanOrEqual(top)
  expect(run.y + SPRITE_HEIGHT * BEAD).toBeLessThanOrEqual(top + viewport.height)
}

function expectClearOfBall(run, pointer) {
  const gap = Math.abs(pointer.x - palmX(run))
  expect(gap).toBeGreaterThanOrEqual(chargeRadius(AUTO_CHARGE))
  expect(gap).toBeLessThanOrEqual(MOST_REACH + BEAD / 2)
}

function runToStop(run) {
  const positions = []
  for (let frame = 0; frame < RUN_FRAME_LIMIT; frame++) {
    const arrived = stepRun(run, FRAME_SECONDS)
    positions.push(run.x)
    if (arrived) return positions
  }
  return positions
}

function throwRecoils(facing) {
  const fighter = { phase: 'throw', phaseTime: 0, facing }
  const recoils = []
  while (fighter.phase === 'throw') {
    recoils.push(recoilOf(fighter))
    stepThrow({}, fighter, THROW_STEP)
  }
  return { recoils, after: recoilOf(fighter) }
}

function reachOf(bead) {
  return Math.hypot(bead.dx, bead.dy)
}

describe('fireball meeting point', () => {
  test('the ball stops short of the target by the radius of the pointer ball', () => {
    expect(meetingDistance(260, 80)).toBe(180)
    expect(meetingDistance(140, 0)).toBe(140)
  })

  test('a pointer ball wider than the gap meets the ball where it starts', () => {
    expect(meetingDistance(200, 200)).toBe(0)
    expect(meetingDistance(200, 500)).toBe(0)
  })
})

describe('pointer ball radius', () => {
  test('is positive with no charge', () => {
    expect(chargeRadius(0)).toBeGreaterThan(0)
  })

  test('grows with the charge', () => {
    const radii = CHARGES.map(chargeRadius)
    radii.slice(1).forEach((radius, index) => expect(radius).toBeGreaterThan(radii[index]))
  })
})

describe('beads', () => {
  test('a bead is a third of a tile and snap lands on whole beads', () => {
    expect(BEAD).toBe(PITCH / 3)
    for (const value of [0, 1.4, 1.6, 4.4, -7.7, 100.2]) {
      const snapped = snap(value)
      expect(Math.round(snapped / BEAD) * BEAD).toBeCloseTo(snapped, 9)
      expect(Math.abs(snapped - value)).toBeLessThanOrEqual(BEAD / 2)
    }
  })

  test('runs join equal tones along a row and skip empty cells', () => {
    const tones = new Uint8Array([1, 1, 0, 2, 2, 2, 0, 0, 3, 3, 3, 1])
    expect(runsOf(tones, 6)).toEqual([
      { tone: 1, col: 0, row: 0, length: 2 },
      { tone: 2, col: 3, row: 0, length: 3 },
      { tone: 3, col: 2, row: 1, length: 3 },
      { tone: 1, col: 5, row: 1, length: 1 },
    ])
  })

  test('runs of the same sprite are worked out once', () => {
    const tones = new Uint8Array([4, 4, 0, 4])
    expect(runsOf(tones, 4)).toBe(runsOf(tones, 4))
  })

  test('a mirrored run covers the mirrored cells of the row', () => {
    expect(mirroredCol(2, 3, 10, false)).toBe(2)
    expect(mirroredCol(2, 3, 10, true)).toBe(5)
    expect(mirroredCol(0, 10, 10, true)).toBe(0)
    expect(mirroredCol(mirroredCol(4, 2, 10, true), 2, 10, true)).toBe(4)
  })
})

describe('run in', () => {
  test('comes in from the far side and faces the pointer', () => {
    for (const viewport of [...VIEWPORTS, ...NARROW]) {
      for (const { pointer, run } of plansIn(viewport)) {
        if (!run) continue
        expect(run.facing).toBe(pointer.x < viewport.width / 2 ? -1 : 1)
        expect(Math.sign(pointer.x - palmX(run))).toBe(run.facing)
        expect(Math.sign(run.stopX - run.x)).toBe(run.facing)
      }
    }
  })

  test('always comes on a wide viewport', () => {
    for (const viewport of VIEWPORTS) expect(plansIn(viewport).every(({ run }) => run)).toBe(true)
  })

  test('stands with the palms level with the pointer unless the viewport edge is in the way', () => {
    const viewport = VIEWPORTS[0]
    const pointer = { x: 900, y: 420 }
    const run = planRun(engineAt(viewport, pointer), 0)
    expect(Math.abs(run.y + PALM_POINT.row * BEAD - (pointer.y + SCROLL_TOP))).toBeLessThanOrEqual(BEAD / 2)
  })

  test('stands outside the pointer ball and at most 260 px from the pointer', () => {
    for (const viewport of [...VIEWPORTS, ...NARROW]) {
      for (const { pointer, run } of plansIn(viewport)) if (run) expectClearOfBall(run, pointer)
    }
  })

  test('stays inside the viewport', () => {
    for (const viewport of [...VIEWPORTS, ...NARROW]) {
      for (const top of SCROLL_TOPS) {
        for (const { run } of plansIn(viewport, top)) if (run) expectStandsInside(run, viewport, top)
      }
    }
  })

  test('on a narrow viewport with the pointer mid-screen it stays away or stands whole and clear of the ball', () => {
    const { pointer, ...viewport } = MOBILE_MIDDLE
    const run = planRun(engineAt(viewport, pointer), 0)
    if (run) {
      expectStandsInside(run, viewport, SCROLL_TOP)
      expectClearOfBall(run, pointer)
    }
  })

  test('stays away when there is no room beside the pointer ball', () => {
    const { pointer, ...viewport } = NO_ROOM
    expect(planRun(engineAt(viewport, pointer), 0)).toBeNull()
  })

  test('arrives exactly at the stop without passing it', () => {
    for (const pointer of [{ x: 900, y: 420 }, { x: 300, y: 200 }]) {
      const run = planRun(engineAt(VIEWPORTS[0], pointer), 0)
      const positions = runToStop(run)
      expect(positions.at(-1)).toBe(run.stopX)
      expect(positions.every((x) => (run.stopX - x) * run.facing >= 0)).toBe(true)
      expect(positions.length).toBeLessThan(RUN_FRAME_LIMIT)
    }
  })
})

describe('recoil', () => {
  test('is zero outside the throw', () => {
    for (const phase of ['run', 'windup', 'recover', 'guard']) {
      expect(recoilOf({ phase, phaseTime: 0.1, facing: 1 })).toBe(0)
      expect(recoilOf({ phase, phaseTime: 0.1, facing: -1 })).toBe(0)
    }
  })

  test('pushes back from the throw and returns to zero at its end', () => {
    for (const facing of [1, -1]) {
      const { recoils, after } = throwRecoils(facing)
      const furthest = recoils.reduce((most, recoil) => (Math.abs(recoil) > Math.abs(most) ? recoil : most), 0)
      expect(Math.sign(furthest)).toBe(-facing)
      expect(Math.abs(furthest)).toBeCloseTo(PITCH, 1)
      expect(Math.abs(recoils[0])).toBeLessThan(0.5)
      expect(Math.abs(recoils.at(-1))).toBeLessThan(0.5)
      expect(after).toBe(0)
    }
  })
})

describe('clash shapes', () => {
  test('the flash lies on the near side and has its brightest bead at the centre', () => {
    expect(FLASH_BEADS.length).toBeGreaterThan(0)
    expect(FLASH_BEADS.every((bead) => bead.dx <= 1)).toBe(true)
    expect(FLASH_BEADS.some((bead) => bead.dx < -1)).toBe(true)
    expect(FLASH_BEADS.find((bead) => bead.dx === 0 && bead.dy === 0)?.tone).toBe(11)
  })

  test('the ring lies on the near side, on its radius, and grows with it', () => {
    const radii = [7, 10, 14, 20]
    const rings = radii.map(ringBeads)
    rings.forEach((ring, index) => {
      expect(ring.length).toBeGreaterThan(0)
      expect(ring.every((bead) => bead.dx <= 1)).toBe(true)
      expect(ring.every((bead) => reachOf(bead) <= radii[index] && reachOf(bead) >= radii[index] - 1.6)).toBe(true)
    })
    const outermost = rings.map((ring) => Math.max(...ring.map(reachOf)))
    outermost.slice(1).forEach((reach, index) => expect(reach).toBeGreaterThan(outermost[index]))
  })
})
