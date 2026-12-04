import { clamp, cubicInOut } from '../../../lib/motion.js'

export function createTween(point) {
  return { from: point, to: point, start: 0, duration: 0 }
}

export function tweenPoint(tween, time) {
  if (time >= tween.start + tween.duration) return tween.to
  const progress = cubicInOut(clamp((time - tween.start) / tween.duration))
  return {
    x: tween.from.x + (tween.to.x - tween.from.x) * progress,
    row: tween.from.row + (tween.to.row - tween.from.row) * progress,
  }
}

export function retarget(tween, point, time, duration) {
  tween.from = tweenPoint(tween, time)
  tween.to = point
  tween.start = time
  tween.duration = duration
}
