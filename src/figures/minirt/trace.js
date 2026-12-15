export const EPSILON = 1e-6
export const SHADOW_BIAS = 1e-4

export function createRay() {
  return { ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 1 }
}

export function createHit() {
  return { t: Infinity, nx: 0, ny: 0, nz: 0, base: 0, index: -1 }
}

function record(hit, t, nx, ny, nz, base) {
  hit.t = t
  hit.nx = nx
  hit.ny = ny
  hit.nz = nz
  hit.base = base
  return true
}

export function hitSphere(sphere, ray, hit) {
  const ocx = ray.ox - sphere.x
  const ocy = ray.oy - sphere.y
  const ocz = ray.oz - sphere.z
  const b = ocx * ray.dx + ocy * ray.dy + ocz * ray.dz
  const disc = b * b - (ocx * ocx + ocy * ocy + ocz * ocz - sphere.radius * sphere.radius)
  if (disc < 0) return false
  const root = Math.sqrt(disc)
  const t = -b - root > EPSILON ? -b - root : -b + root
  if (!(t > EPSILON && t < hit.t)) return false
  const r = sphere.radius
  return record(hit, t, (ocx + t * ray.dx) / r, (ocy + t * ray.dy) / r, (ocz + t * ray.dz) / r, sphere.base)
}

export function hitPlane(plane, ray, hit) {
  const denom = ray.dx * plane.nx + ray.dy * plane.ny + ray.dz * plane.nz
  if (Math.abs(denom) < EPSILON) return false
  const t = ((plane.x - ray.ox) * plane.nx + (plane.y - ray.oy) * plane.ny + (plane.z - ray.oz) * plane.nz) / denom
  if (!(t > EPSILON && t < hit.t)) return false
  return record(hit, t, plane.nx, plane.ny, plane.nz, plane.base)
}

function bodyRoot(cylinder, ray, t, hit) {
  if (!(t > EPSILON && t < hit.t)) return false
  const cx = ray.ox + t * ray.dx - cylinder.x
  const cy = ray.oy + t * ray.dy - cylinder.y
  const cz = ray.oz + t * ray.dz - cylinder.z
  const m = cx * cylinder.ax + cy * cylinder.ay + cz * cylinder.az
  if (Math.abs(m) > cylinder.height / 2) return false
  const nx = cx - cylinder.ax * m
  const ny = cy - cylinder.ay * m
  const nz = cz - cylinder.az * m
  const length = Math.sqrt(nx * nx + ny * ny + nz * nz)
  return record(hit, t, nx / length, ny / length, nz / length, cylinder.base)
}

function hitBody(cylinder, ray, hit) {
  const { ax, ay, az } = cylinder
  const along = ray.dx * ax + ray.dy * ay + ray.dz * az
  const dx = ray.dx - ax * along
  const dy = ray.dy - ay * along
  const dz = ray.dz - az * along
  const ocx = ray.ox - cylinder.x
  const ocy = ray.oy - cylinder.y
  const ocz = ray.oz - cylinder.z
  const offset = ocx * ax + ocy * ay + ocz * az
  const xx = ocx - ax * offset
  const xy = ocy - ay * offset
  const xz = ocz - az * offset
  const a = dx * dx + dy * dy + dz * dz
  if (a < EPSILON * EPSILON) return false
  const b = 2 * (dx * xx + dy * xy + dz * xz)
  const c = xx * xx + xy * xy + xz * xz - cylinder.radius * cylinder.radius
  const disc = b * b - 4 * a * c
  if (disc < 0) return false
  const root = Math.sqrt(disc)
  const near = bodyRoot(cylinder, ray, (-b - root) / (2 * a), hit)
  return bodyRoot(cylinder, ray, (-b + root) / (2 * a), hit) || near
}

function hitCap(cylinder, ray, side, hit) {
  const { ax, ay, az } = cylinder
  const denom = ray.dx * ax + ray.dy * ay + ray.dz * az
  if (Math.abs(denom) < EPSILON) return false
  const half = side * cylinder.height / 2
  const cx = cylinder.x + ax * half
  const cy = cylinder.y + ay * half
  const cz = cylinder.z + az * half
  const t = ((cx - ray.ox) * ax + (cy - ray.oy) * ay + (cz - ray.oz) * az) / denom
  if (!(t > EPSILON && t < hit.t)) return false
  const px = ray.ox + t * ray.dx - cx
  const py = ray.oy + t * ray.dy - cy
  const pz = ray.oz + t * ray.dz - cz
  if (px * px + py * py + pz * pz > cylinder.radius * cylinder.radius) return false
  return record(hit, t, ax, ay, az, cylinder.base)
}

export function hitCylinder(cylinder, ray, hit) {
  const body = hitBody(cylinder, ray, hit)
  const top = hitCap(cylinder, ray, 1, hit)
  return hitCap(cylinder, ray, -1, hit) || top || body
}

const HITS = { sphere: hitSphere, plane: hitPlane, cylinder: hitCylinder }

export function nearest(objects, ray, hit) {
  hit.t = Infinity
  hit.index = -1
  for (let i = 0; i < objects.length; i += 1) {
    if (HITS[objects[i].kind](objects[i], ray, hit)) hit.index = i
  }
  return hit.t < Infinity
}

export function blocked(objects, light, x, y, z, probe, block) {
  const lx = light.x - x
  const ly = light.y - y
  const lz = light.z - z
  const distance = Math.sqrt(lx * lx + ly * ly + lz * lz)
  if (distance < EPSILON) return false
  probe.ox = x
  probe.oy = y
  probe.oz = z
  probe.dx = lx / distance
  probe.dy = ly / distance
  probe.dz = lz / distance
  return nearest(objects, probe, block) && block.t < distance - SHADOW_BIAS
}

export function brightness(scene, ray, hit, probe, block) {
  if (!nearest(scene.objects, ray, hit)) return -1
  const facing = hit.nx * ray.dx + hit.ny * ray.dy + hit.nz * ray.dz > 0 ? -1 : 1
  const nx = hit.nx * facing
  const ny = hit.ny * facing
  const nz = hit.nz * facing
  const px = ray.ox + hit.t * ray.dx
  const py = ray.oy + hit.t * ray.dy
  const pz = ray.oz + hit.t * ray.dz
  const { light } = scene
  const lx = light.x - px
  const ly = light.y - py
  const lz = light.z - pz
  const distance = Math.sqrt(lx * lx + ly * ly + lz * lz)
  const ambient = hit.base * scene.ambient
  if (distance < EPSILON) return ambient
  const diffuse = (nx * lx + ny * ly + nz * lz) / distance
  if (diffuse <= 0) return ambient
  const base = hit.base
  if (blocked(scene.objects, light, px + nx * SHADOW_BIAS, py + ny * SHADOW_BIAS, pz + nz * SHADOW_BIAS, probe, block)) return ambient
  return ambient + base * scene.ratio * diffuse
}
