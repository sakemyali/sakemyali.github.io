const EASE_SECONDS = 0.23
const DIM_DROP = 0.65

export function createFocus(roleCount) {
  return { lit: new Float32Array(roleCount), dim: new Float32Array(roleCount) }
}

function targets(focus, index) {
  if (focus === null || focus === undefined) return { lit: 0, dim: 0 }
  if (String(index) === String(focus)) return { lit: 1, dim: 0 }
  return { lit: 0, dim: 1 }
}

function easeTowards(current, target, seconds) {
  if (seconds <= 0) return target
  return current + (target - current) * (1 - Math.exp(-seconds / EASE_SECONDS))
}

export function easeFocus(state, focus, seconds) {
  for (let index = 0; index < state.lit.length; index++) {
    const target = targets(focus, index)
    state.lit[index] = easeTowards(state.lit[index], target.lit, seconds)
    state.dim[index] = easeTowards(state.dim[index], target.dim, seconds)
  }
}

export function particleTone(state, role, particle) {
  const dim = state.dim[role.index]
  if (particle.thin < dim * DIM_DROP) return 0
  if (particle.pick < state.lit[role.index]) return 4
  if (particle.pick < dim) return 1
  return role.tone
}

export function rungVisible(state, thin) {
  let dimmest = 0
  for (const dim of state.dim) dimmest = Math.max(dimmest, dim)
  return thin >= dimmest * DIM_DROP
}
