import { clamp, cubicInOut } from '../../lib/motion.js'

export function cursorAt(cursor, t) {
  const segments = cursor.segs
  let previous = segments[0].to(t)
  let tool = segments[0].tool
  for (let i = 1; i < segments.length; i++) {
    const segment = segments[i]
    if (t < segment.t0) break
    const end = segment.to(t)
    if (t <= segment.t1) return pointOnSegment(cursor, segment, previous, end, t)
    previous = end
    tool = segment.tool
  }
  return { ...previous, tool, kind: 'idle' }
}

function pointOnSegment(cursor, segment, previous, end, t) {
  const progress = cubicInOut(clamp((t - segment.t0) / Math.max(1e-6, segment.t1 - segment.t0)))
  const dx = end.x - previous.x
  const dy = end.y - previous.y
  const state = { tool: segment.tool, kind: segment.kind, segment }
  if (segment.kind === 'move') {
    const bow = Math.sin(Math.PI * progress) * 0.14 * cursor.bow
    return { x: previous.x + dx * progress - dy * bow, y: previous.y + dy * progress + dx * bow, ...state }
  }
  if (segment.kind === 'drag') return { x: previous.x + dx * progress, y: previous.y + dy * progress, ...state }
  return { ...end, ...state }
}
