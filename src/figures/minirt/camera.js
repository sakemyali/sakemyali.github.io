import { clampLight, LIGHT_LIMITS, LIGHT_PLANE_Z } from './scene.js'

const EYE = { x: 0, y: 6, z: -7 }
const TARGET = { x: 0, y: 0.5, z: 0.6 }
const MIN_HALF_WIDTH = 0.4
const MIN_HALF_HEIGHT = 0.27

function unit(x, y, z) {
  const length = Math.sqrt(x * x + y * y + z * z)
  return { x: x / length, y: y / length, z: z / length }
}

export function makeCamera(width, height) {
  const forward = unit(TARGET.x - EYE.x, TARGET.y - EYE.y, TARGET.z - EYE.z)
  const right = unit(forward.z, 0, -forward.x)
  const up = {
    x: forward.y * right.z - forward.z * right.y,
    y: forward.z * right.x - forward.x * right.z,
    z: forward.x * right.y - forward.y * right.x,
  }
  const aspect = width / height
  const halfHeight = Math.max(MIN_HALF_HEIGHT, MIN_HALF_WIDTH / aspect)
  return { eye: EYE, forward, right, up, width, height, halfWidth: halfHeight * aspect, halfHeight }
}

export function aimRay(camera, x, y, ray) {
  const u = (2 * x / camera.width - 1) * camera.halfWidth
  const v = (1 - 2 * y / camera.height) * camera.halfHeight
  const { forward, right, up } = camera
  const dx = forward.x + u * right.x + v * up.x
  const dy = forward.y + u * right.y + v * up.y
  const dz = forward.z + u * right.z + v * up.z
  const length = Math.sqrt(dx * dx + dy * dy + dz * dz)
  ray.ox = camera.eye.x
  ray.oy = camera.eye.y
  ray.oz = camera.eye.z
  ray.dx = dx / length
  ray.dy = dy / length
  ray.dz = dz / length
  return ray
}

function depthOnLightPlane(camera, height) {
  const { eye, forward } = camera
  return (height - eye.y) * forward.y + (LIGHT_PLANE_Z - eye.z) * forward.z
}

export function lightAt(camera, x, y, ray) {
  aimRay(camera, x, y, ray)
  const t = (LIGHT_PLANE_Z - ray.oz) / ray.dz
  const height = ray.oy + t * ray.dy
  const lifted = Math.max(height, LIGHT_LIMITS.low)
  const across = ray.ox + t * ray.dx - camera.eye.x
  return clampLight(camera.eye.x + across * depthOnLightPlane(camera, lifted) / depthOnLightPlane(camera, height), lifted)
}

export function project(camera, point) {
  const dx = point.x - camera.eye.x
  const dy = point.y - camera.eye.y
  const dz = point.z - camera.eye.z
  const depth = dx * camera.forward.x + dy * camera.forward.y + dz * camera.forward.z
  const u = (dx * camera.right.x + dy * camera.right.y + dz * camera.right.z) / depth / camera.halfWidth
  const v = (dx * camera.up.x + dy * camera.up.y + dz * camera.up.z) / depth / camera.halfHeight
  return { x: (u + 1) / 2 * camera.width, y: (1 - v) / 2 * camera.height }
}

export function inView(camera, point, margin) {
  const spot = project(camera, point)
  return spot.x >= margin && spot.y >= margin && spot.x <= camera.width - margin && spot.y <= camera.height - margin
}
