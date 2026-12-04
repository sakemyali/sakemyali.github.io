import { describe, expect, test, vi } from 'vitest'
import { PITCH } from '../../src/lab/engine/constants.js'
import { launchBall, meetingDistance } from '../../src/lab/idle/ball.js'
import { BEAD, mirroredCol, runsOf, snap } from '../../src/lab/idle/beads.js'
import { TARGET_RADIUS } from '../../src/lab/idle/target.js'
import { palmPoint, planWalk, pointerPoint, stepWalk } from '../../src/lab/idle/place.js'
import { stepIdle } from '../../src/lab/idle/schedule.js'
import { FLASH_BEADS, ringBeads } from '../../src/lab/idle/shapes.js'
import { BALL_WIDTH, BODY_LEFT, BODY_WIDTH, PALM_POINT, SPRITE_HEIGHT, SPRITE_WIDTH, spriteFor } from '../../src/lab/idle/sprites.js'
import { recoilOf, stepThrow } from '../../src/lab/idle/throw.js'
import { chargeRadius } from '../../src/lab/zones/charge.js'

const FRAME_SECONDS = 1 / 60
const WALK_DISTANCE = 8 * PITCH
const WALK_SPEED = 55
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
const NO_ROOM = { width: 280, height: 640, pointer: { x: 140, y: 320 } }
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

function palmX(walk) {
  const col = walk.facing > 0 ? PALM_POINT.col : SPRITE_WIDTH - PALM_POINT.col
  return walk.stopX + col * BEAD
}

function plansIn(viewport, top = SCROLL_TOP) {
  return pointersIn(viewport).map((pointer) => ({ pointer, walk: planWalk(engineAt(viewport, pointer, top), 0) }))
}

function expectStandsInside(walk, viewport, top) {
  for (const x of [walk.x, walk.stopX]) {
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x + SPRITE_WIDTH * BEAD).toBeLessThanOrEqual(viewport.width)
  }
  expect(walk.y).toBeGreaterThanOrEqual(top)
  expect(walk.y + SPRITE_HEIGHT * BEAD).toBeLessThanOrEqual(top + viewport.height)
}

function expectClearOfBall(walk, pointer) {
  const gap = Math.abs(pointer.x - palmX(walk))
  const radius = TARGET_RADIUS
  const front = BODY_LEFT + BODY_WIDTH
  const frontX = walk.stopX + BEAD * (walk.facing > 0 ? front : SPRITE_WIDTH - front)
  expect((pointer.x - frontX) * walk.facing).toBeGreaterThanOrEqual(radius)
  expect(gap).toBeGreaterThanOrEqual(radius)
  expect(gap).toBeLessThanOrEqual(MOST_REACH + BEAD / 2)
}

function enteringEngine() {
  const engine = engineAt(VIEWPORTS[0], { x: 900, y: 420, inside: true, activeAt: 0 })
  return { ...engine, fighter: planWalk(engine, 0), beads: { sprites: [], particles: [] }, idleEffects: [], glows: [], overlay: new Uint8Array() }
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

describe('idle walk', () => {
  test('faces the pointer and starts up to eight tiles behind the stop', () => {
    for (const viewport of [...VIEWPORTS, ...NARROW]) {
      for (const { pointer, walk } of plansIn(viewport)) {
        if (!walk) continue
        expect(walk.facing).toBe(pointer.x < viewport.width / 2 ? -1 : 1)
        expect(Math.sign(pointer.x - palmX(walk))).toBe(walk.facing)
        const rightmost = Math.floor(viewport.width / BEAD) * BEAD - SPRITE_WIDTH * BEAD
        const room = walk.facing > 0 ? walk.stopX : rightmost - walk.stopX
        expect((walk.stopX - walk.x) * walk.facing).toBe(Math.min(WALK_DISTANCE, room))
      }
    }
  })

  test('always comes on a wide viewport', () => {
    for (const viewport of VIEWPORTS) expect(plansIn(viewport).every(({ walk }) => walk)).toBe(true)
  })

  test('stands with the palms level with the pointer unless the viewport edge is in the way', () => {
    const viewport = VIEWPORTS[0]
    const pointer = { x: 900, y: 420 }
    const walk = planWalk(engineAt(viewport, pointer), 0)
    expect(Math.abs(walk.y + PALM_POINT.row * BEAD - (pointer.y + SCROLL_TOP))).toBeLessThanOrEqual(BEAD / 2)
  })

  test('stands outside the pointer ball and at most 260 px from the pointer', () => {
    for (const viewport of [...VIEWPORTS, ...NARROW]) {
      for (const { pointer, walk } of plansIn(viewport)) if (walk) expectClearOfBall(walk, pointer)
    }
  })

  test('stays inside the viewport', () => {
    for (const viewport of [...VIEWPORTS, ...NARROW]) {
      for (const top of SCROLL_TOPS) {
        for (const { walk } of plansIn(viewport, top)) if (walk) expectStandsInside(walk, viewport, top)
      }
    }
  })

  test('on a narrow viewport with the pointer mid-screen it stays away or stands whole and clear of the ball', () => {
    const { pointer, ...viewport } = MOBILE_MIDDLE
    const walk = planWalk(engineAt(viewport, pointer), 0)
    if (walk) {
      expectStandsInside(walk, viewport, SCROLL_TOP)
      expectClearOfBall(walk, pointer)
    }
  })

  test('stays away when there is no room beside the pointer ball', () => {
    const { pointer, ...viewport } = NO_ROOM
    expect(planWalk(engineAt(viewport, pointer), 0)).toBeNull()
  })

  test('stays away when the viewport is too short for the pose', () => {
    const viewport = { width: 1280, height: SPRITE_HEIGHT * BEAD - 1 }
    expect(planWalk(engineAt(viewport, { x: 900, y: 30 }), 0)).toBeNull()
  })

  test('alternates the two walk frames every fifth of a second', () => {
    const pose = (phaseTime) => spriteFor({ phase: 'walk', phaseTime })
    expect(pose(0.19)).toBe(pose(0))
    expect(pose(0.2)).not.toBe(pose(0))
    expect(pose(0.39)).toBe(pose(0.2))
    expect(pose(0.4)).toBe(pose(0))
  })

  test('walks at 55 px/s and lands exactly on the stop in either direction', () => {
    for (const pointer of [{ x: 900, y: 420 }, { x: 300, y: 200 }]) {
      const walk = planWalk(engineAt(VIEWPORTS[0], pointer), 0)
      const start = walk.x
      expect(stepWalk(walk, 1)).toBe(false)
      expect(walk.x).toBe(start + walk.facing * WALK_SPEED)
      expect(stepWalk(walk, 1)).toBe(true)
      expect(walk.x).toBe(walk.stopX)
    }
  })
})

describe('idle appearance', () => {
  test('gathers into the guard pose for 0.35 seconds before taking a step', () => {
    const engine = enteringEngine()
    const { fighter, beads } = engine
    const start = fighter.x
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    try {
      stepIdle(engine, 0, 0)
      const scatteredY = beads.particles[0].y
      stepIdle(engine, 349, 0.349)
      expect(beads.particles[0].y).toBeGreaterThan(scatteredY)
      expect(beads.sprites).toHaveLength(0)
      expect(fighter.phase).toBe('appear')
      stepIdle(engine, 350, 0.001)
      expect(beads.particles).toHaveLength(0)
      expect(beads.sprites[0].tones).toBe(spriteFor({ phase: 'guard' }))
      expect(fighter.x).toBe(start)
      expect(fighter.phase).toBe('walk')
      stepIdle(engine, 360, 0.01)
      expect(fighter.x).toBeCloseTo(start + fighter.facing * WALK_SPEED * 0.01)
    } finally {
      random.mockRestore()
    }
  })

  test.each([0.2, 0.35])('activity at %s seconds interrupts the entrance and the scatter clears', (age) => {
    const engine = enteringEngine()
    const now = age * 1000
    stepIdle(engine, now, age)
    engine.pointer.activeAt = now + 1
    stepIdle(engine, now + 1, FRAME_SECONDS)
    expect(engine.fighter).toBeNull()
    expect(engine.beads.sprites).toHaveLength(0)
    expect(engine.idleEffects).toHaveLength(1)
    stepIdle(engine, now + 201, 0.2)
    expect(engine.idleEffects).toHaveLength(0)
    expect(engine.beads.particles).toHaveLength(0)
  })
})

describe('recoil', () => {
  test('is zero outside the throw', () => {
    for (const phase of ['appear', 'walk', 'windup', 'recover', 'guard']) {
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

describe('fireball', () => {
  const STEP = 1 / 240
  const MOST_STEPS = 2000

  function flightEngine() {
    const grid = { width: 1280, height: 800, view: { top: 0 }, cols: 0, rows: 0, base: 0, shake: 0, near: () => {} }
    return { press: null, pointer: { x: 900, y: 420 }, grid, beads: { sprites: [], particles: [] }, idleEffects: [], glows: [] }
  }

  test('flies up to the resting ball and stops at its edge', () => {
    const engine = flightEngine()
    const fighter = { x: 300, y: 420 - PALM_POINT.row * BEAD, facing: 1 }
    launchBall(engine, fighter)
    const [flight] = engine.idleEffects
    const from = palmPoint(fighter)
    const to = pointerPoint(engine)
    let steps = 0
    while (steps < MOST_STEPS && flight.step(engine, STEP)) steps++
    const last = engine.beads.sprites.at(-1)
    const front = last.x + BALL_WIDTH * BEAD
    expect(steps).toBeLessThan(MOST_STEPS)
    expect(engine.beads.sprites).toHaveLength(steps)
    expect(to.x - front).toBeGreaterThanOrEqual(TARGET_RADIUS - BEAD)
    expect(to.x - front).toBeLessThanOrEqual(TARGET_RADIUS + 2 * BEAD)
    expect(front).toBeGreaterThan(from.x)
    expect(engine.idleEffects).toHaveLength(2)
  })
})
