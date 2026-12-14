export const OBJECTS = [
  { kind: 'plane', x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, base: 0.62 },
  { kind: 'sphere', x: -1.5, y: 1.05, z: 0.2, radius: 1.05, base: 1 },
  { kind: 'cylinder', x: 1.55, y: 0.95, z: 0.5, ax: 0, ay: 1, az: 0, radius: 0.72, height: 1.9, base: 0.95 },
]

export const AMBIENT = 0.2
export const RATIO = 0.8

export const LIGHT_PLANE_Z = -1.6
export const LIGHT_START = { x: -0.3, y: 3.4, z: LIGHT_PLANE_Z }
export const LIGHT_LIMITS = { left: -6, right: 6, low: 0.8, high: 5 }

export function createScene(light) {
  return { objects: OBJECTS, ambient: AMBIENT, ratio: RATIO, light }
}

export function clampLight(x, y) {
  return {
    x: Math.min(LIGHT_LIMITS.right, Math.max(LIGHT_LIMITS.left, x)),
    y: Math.min(LIGHT_LIMITS.high, Math.max(LIGHT_LIMITS.low, y)),
    z: LIGHT_PLANE_Z,
  }
}

export function orbitLight(seconds) {
  return clampLight(LIGHT_START.x + 1.6 * Math.sin(seconds * 0.45), LIGHT_START.y - 0.4 * Math.sin(seconds * 0.7))
}
