import { describe, expect, test } from 'vitest'
import { blocked, brightness, createHit, createRay, hitCylinder, hitPlane, hitSphere, nearest } from '../../src/figures/minirt/trace.js'
import { createScene, LIGHT_LIMITS, LIGHT_PLANE_Z, LIGHT_START, OBJECTS, orbitLight } from '../../src/figures/minirt/scene.js'
import { aimRay, inView, lightAt, makeCamera, project } from '../../src/figures/minirt/camera.js'
import { isOutline, levelAt, LEVELS, traceGrid } from '../../src/figures/minirt/drawScene.js'

function ray(ox, oy, oz, dx, dy, dz) {
  const length = Math.hypot(dx, dy, dz)
  return { ox, oy, oz, dx: dx / length, dy: dy / length, dz: dz / length }
}

const SPHERE = { kind: 'sphere', x: 0, y: 0, z: 5, radius: 1, base: 1 }
const FLOOR = { kind: 'plane', x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, base: 1 }
const CYLINDER = { kind: 'cylinder', x: 0, y: 0, z: 5, ax: 0, ay: 1, az: 0, radius: 1, height: 2, base: 1 }

describe('sphere', () => {
  test('hits the near side with an outward normal', () => {
    const hit = createHit()
    expect(hitSphere(SPHERE, ray(0, 0, 0, 0, 0, 1), hit)).toBe(true)
    expect(hit.t).toBeCloseTo(4)
    expect([hit.nx, hit.ny, hit.nz]).toEqual([0, 0, -1])
  })

  test('misses a ray that passes beside it', () => {
    expect(hitSphere(SPHERE, ray(2, 0, 0, 0, 0, 1), createHit())).toBe(false)
  })

  test('takes the far root from inside', () => {
    const hit = createHit()
    expect(hitSphere(SPHERE, ray(0, 0, 5, 1, 0, 0), hit)).toBe(true)
    expect(hit.t).toBeCloseTo(1)
  })

  test('ignores a sphere behind the ray', () => {
    expect(hitSphere(SPHERE, ray(0, 0, 10, 0, 0, 1), createHit())).toBe(false)
  })
})

describe('plane', () => {
  test('hits from above with its normal', () => {
    const hit = createHit()
    expect(hitPlane(FLOOR, ray(0, 2, 0, 0, -1, 1), hit)).toBe(true)
    expect(hit.t).toBeCloseTo(2 * Math.SQRT2)
    expect(hit.ny).toBe(1)
  })

  test('misses a parallel ray and one pointing away', () => {
    expect(hitPlane(FLOOR, ray(0, 2, 0, 0, 0, 1), createHit())).toBe(false)
    expect(hitPlane(FLOOR, ray(0, 2, 0, 0, 1, 1), createHit())).toBe(false)
  })
})

describe('cylinder', () => {
  test('hits the body with a radial normal', () => {
    const hit = createHit()
    expect(hitCylinder(CYLINDER, ray(0, 0.5, 0, 0, 0, 1), hit)).toBe(true)
    expect(hit.t).toBeCloseTo(4)
    expect(hit.nx).toBeCloseTo(0)
    expect(hit.ny).toBeCloseTo(0)
    expect(hit.nz).toBeCloseTo(-1)
  })

  test('hits the top cap from above', () => {
    const hit = createHit()
    expect(hitCylinder(CYLINDER, ray(0, 5, 5, 0, -1, 0), hit)).toBe(true)
    expect(hit.t).toBeCloseTo(4)
    expect(hit.ny).toBe(1)
  })

  test('misses past its height and beside it', () => {
    expect(hitCylinder(CYLINDER, ray(0, 1.5, 0, 0, 0, 1), createHit())).toBe(false)
    expect(hitCylinder(CYLINDER, ray(2, 0, 0, 0, 0, 1), createHit())).toBe(false)
  })
})

describe('nearest and shading', () => {
  const objects = [FLOOR, { ...SPHERE, x: 0, y: 1, z: 0 }]
  const light = { x: 0, y: 5, z: 0 }
  const scene = { objects, ambient: 0.2, ratio: 0.8, light }

  test('nearest keeps the closest object', () => {
    const hit = createHit()
    expect(nearest(objects, ray(0, 4, 0, 0, -1, 0), hit)).toBe(true)
    expect(hit.t).toBeCloseTo(2)
  })

  test('a floor point under the sphere is in shadow and one beside it is lit', () => {
    expect(blocked(objects, light, 0, 1e-4, 0, createRay(), createHit())).toBe(true)
    expect(blocked(objects, light, 3, 1e-4, 0, createRay(), createHit())).toBe(false)
  })

  test('a shadowed point gets ambient only, a lit one adds Lambert diffuse', () => {
    const probe = createRay()
    const block = createHit()
    const under = ray(3, 1, 0, -2.5, -1, 0)
    expect(brightness(scene, under, createHit(), probe, block)).toBeCloseTo(0.2)
    const beside = ray(3, 2, 0, 0, -1, 0)
    const cosine = 5 / Math.hypot(3, 5)
    expect(brightness(scene, beside, createHit(), probe, block)).toBeCloseTo(0.2 + 0.8 * cosine)
  })

  test('a miss returns -1', () => {
    expect(brightness(scene, ray(0, 2, 0, 0, 1, 0), createHit(), createRay(), createHit())).toBe(-1)
  })
})

describe('camera and grid', () => {
  test('a point dragged to on screen projects back to the same place', () => {
    const camera = makeCamera(800, 300)
    const light = lightAt(camera, 200, 80, createRay())
    expect(light.z).toBe(LIGHT_PLANE_Z)
    const spot = project(camera, light)
    expect(spot.x).toBeCloseTo(200)
    expect(spot.y).toBeCloseTo(80)
  })

  test('the light stays above the floor', () => {
    const camera = makeCamera(800, 300)
    expect(lightAt(camera, 400, 299, createRay()).y).toBe(LIGHT_LIMITS.low)
  })

  test('the screen centre ray looks down at the scene', () => {
    const r = aimRay(makeCamera(400, 200), 200, 100, createRay())
    expect(r.dz).toBeGreaterThan(0.7)
    expect(r.dy).toBeLessThan(0)
  })

  test('the default view has a cast shadow on the floor and fully lit surfaces', () => {
    const light = { x: -2.4, y: 3, z: LIGHT_PLANE_Z }
    const tones = Array.from(traceGrid(createScene(light), makeCamera(800, 300), { cols: 80, rows: 30, cell: 10 }, new Float32Array(80 * 30), new Int8Array(80 * 30)))
    const floor = OBJECTS.find((object) => object.kind === 'plane').base
    expect(tones.some((tone) => Math.abs(tone - floor * 0.2) < 1e-6)).toBe(true)
    expect(tones.some((tone) => levelAt(tone) === LEVELS.length - 1)).toBe(true)
  })

  test('tones step through the palette from shadow to full light', () => {
    expect(levelAt(0)).toBe(0)
    expect(levelAt(1)).toBe(LEVELS.length - 1)
    const floor = OBJECTS.find((object) => object.kind === 'plane').base
    expect(levelAt(floor * 0.2)).toBe(0)
    expect(levelAt(OBJECTS.find((object) => object.kind === 'sphere').base * 0.2)).toBe(1)
  })

  test('the cylinder face toward the default light is lit, not in the sphere shadow', () => {
    const camera = makeCamera(1055, 410)
    const cylinder = OBJECTS.findIndex((object) => object.kind === 'cylinder')
    const { x, y, z, radius } = OBJECTS[cylinder]
    const face = project(camera, { x: x - radius * Math.SQRT1_2, y, z: z - radius * Math.SQRT1_2 })
    const hit = createHit()
    const tone = brightness(createScene(LIGHT_START), aimRay(camera, face.x, face.y, createRay()), hit, createRay(), createHit())
    expect(hit.index).toBe(cylinder)
    expect(tone).toBeGreaterThan(OBJECTS[cylinder].base * 0.2 + 0.1)
  })

  test('outlines sit on object cells that touch another surface, never on the floor', () => {
    const grid = { cols: 4, rows: 3 }
    const ids = Int8Array.from([0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0])
    expect(isOutline(ids, grid, OBJECTS, 1, 1)).toBe(true)
    expect(isOutline(ids, grid, OBJECTS, 0, 0)).toBe(false)
    const filled = Int8Array.from([1, 1, 1, 1, 1, 1, 1, 1, 1])
    expect(isOutline(filled, { cols: 3, rows: 3 }, OBJECTS, 1, 1)).toBe(false)
    expect(isOutline(filled, { cols: 3, rows: 3 }, OBJECTS, 0, 0)).toBe(false)
  })

  test('the start light, the orbit and a drag to any edge stay inside the frame', () => {
    for (const [width, height] of [[1055, 410], [360, 220], [168, 126], [320, 126], [360, 200]]) {
      const camera = makeCamera(width, height)
      expect(inView(camera, LIGHT_START, 0)).toBe(true)
      for (let t = 0; t < 60; t += 0.5) expect(inView(camera, orbitLight(t), 0)).toBe(true)
      for (const [px, py] of [[5, 5], [width - 5, 5], [5, height - 5], [width - 5, height - 5]]) {
        expect(inView(camera, lightAt(camera, px, py, createRay()), 0)).toBe(true)
      }
    }
  })
})
