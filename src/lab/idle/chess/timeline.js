export const HOPS = [
  { shape: 'fall', seconds: 0.5, from: 2.6, to: 1.5, height: 1.6 },
  { shape: 'squash', seconds: 0.12, from: 1.5, to: 1.5, height: 0 },
  { shape: 'arc', seconds: 0.55, from: 1.5, to: 0.6, height: 0.9 },
  { shape: 'squash', seconds: 0.12, from: 0.6, to: 0.6, height: 0 },
  { shape: 'arc', seconds: 0.3, from: 0.6, to: 0.5, height: 0.3 },
  { shape: 'squash', seconds: 0.11, from: 0.5, to: 0.5, height: 0 },
]

const BOUNCE_SECONDS = HOPS.reduce((total, hop) => total + hop.seconds, 0)

export const STAGES = [
  { name: 'bounce', seconds: BOUNCE_SECONDS },
  { name: 'unfold', seconds: 0.7 },
  { name: 'rest', seconds: 0.35 },
  { name: 'queen', seconds: 0.4 },
  { name: 'wait', seconds: 0.5 },
  { name: 'jump', seconds: 0.6 },
  { name: 'capture', seconds: 1 },
  { name: 'cool', seconds: 1.2 },
]

export const RUN_SECONDS = STAGES.reduce((total, stage) => total + stage.seconds, 0)

const JUMP_LIFT = 0.35
const STRETCH_RISE = 0.4
const STRETCH_DROP = 0.7

function within(list, time) {
  let start = 0
  for (const entry of list) {
    if (time < start + entry.seconds) return { entry, time: time - start, progress: (time - start) / entry.seconds }
    start += entry.seconds
  }
  return null
}

export function stageAt(time) {
  const found = within(STAGES, time)
  return found && { name: found.entry.name, time: found.time, progress: found.progress }
}

function liftOf(hop, progress) {
  if (hop.shape === 'fall') return hop.height * (1 - progress * progress)
  return 4 * hop.height * progress * (1 - progress)
}

function shapeOf(hop, progress) {
  if (hop.shape === 'squash') return 'squashed'
  if (hop.shape === 'arc' && progress < STRETCH_RISE) return 'stretched'
  if (hop.shape === 'fall' && progress > STRETCH_DROP) return 'stretched'
  return 'round'
}

export function ballAt(time) {
  const found = within(HOPS, Math.min(time, BOUNCE_SECONDS - 1e-9))
  const { entry: hop, progress } = found
  return { across: hop.from + (hop.to - hop.from) * progress, lift: liftOf(hop, progress), shape: shapeOf(hop, progress) }
}

export function jumpAt(progress) {
  const eased = (1 - Math.cos(Math.PI * progress)) / 2
  return { across: 2 * eased, up: eased * eased + JUMP_LIFT * Math.sin(Math.PI * progress) }
}
