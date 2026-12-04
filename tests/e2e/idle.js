import { PALETTES, labToHex } from '../../src/lab/colour.js'
import { FIGHTER_COLOURS } from '../../src/lab/idle/palette.js'
import { spriteFor } from '../../src/lab/idle/sprites.js'
import { frameLimit } from './site.js'

const SURFACE = '#FFFFFF'
const BLUE_TONES = [8, 9, 10, 11]
const CORE_TONE = 11
const BAND_ABOVE = 100
const BAND_BELOW = 130
const AWAY = 100
const NEAR = 60
const BALL_CORE = 40
const GAP_ROWS = 40
const SPACING = 3
const CORE_MIN = 8

function coloursFor() {
  const blue = BLUE_TONES.filter((tone) => tone !== CORE_TONE).map((tone) => FIGHTER_COLOURS[tone - 1])
  return {
    body: FIGHTER_COLOURS.filter((colour, index) => colour !== SURFACE && !BLUE_TONES.includes(index + 1)),
    blue,
    core: [FIGHTER_COLOURS[CORE_TONE - 1]],
    fire: PALETTES[0].stops.map(labToHex),
  }
}

export function poseBody(phase) {
  const tones = spriteFor({ phase, phaseTime: 0 })
  const shown = FIGHTER_COLOURS.map((colour, index) => colour !== SURFACE && !BLUE_TONES.includes(index + 1))
  return tones.filter((tone) => tone && shown[tone - 1]).length
}

export function idleFrames(page, point, { limit, quietFrames = 0, count = 0, afterReduced = 0, untilWindup = false }) {
  const shape = { above: BAND_ABOVE, below: BAND_BELOW, away: AWAY, near: NEAR, ballCore: BALL_CORE, gapRows: GAP_ROWS, spacing: SPACING }
  return page.evaluate(
    ({ point, colours, shape, limit, slack, quietFrames, count, afterReduced, untilWindup, coreMin }) =>
      new Promise((done) => {
        const canvas = document.querySelector('canvas.page-grid')
        const context = canvas.getContext('2d', { willReadFrequently: true })
        const packed = (hex) => parseInt(hex.slice(1), 16)
        const kinds = new Map()
        for (const [kind, list] of Object.entries(colours)) for (const hex of list) if (!kinds.has(packed(hex))) kinds.set(packed(hex), kind)
        const rest = new Set([0xffffff, 0xfafaf8])
        const top = Math.max(0, Math.round(point.y - shape.above))
        const bottom = Math.min(canvas.height, Math.round(point.y + shape.below))
        const recorded = []
        const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
        const start = performance.now()
        const guard = setTimeout(() => done({ frames: recorded, timedOut: true }), limit + slack)
        let seen = false
        let quiet = 0
        const blank = () => ({ body: 0, bodyLeft: Infinity, bodyRight: -Infinity, bodyTop: Infinity, bodyBottom: -Infinity, blue: 0, core: 0, blueClose: 0, blueSpots: [], fireNear: 0, fireAway: 0, lit: 0, litAway: 0 })
        const tally = (counts, kind, x, y) => {
          const away = Math.abs(x - point.x) > shape.away
          counts.lit++
          if (away) counts.litAway++
          if (kind === 'body') {
            counts.body++
            counts.bodyLeft = Math.min(counts.bodyLeft, x)
            counts.bodyRight = Math.max(counts.bodyRight, x)
            counts.bodyTop = Math.min(counts.bodyTop, y)
            counts.bodyBottom = Math.max(counts.bodyBottom, y)
          }
          if (kind === 'blue' || kind === 'core') {
            counts.blue++
            if (Math.hypot(x - point.x, y - point.y) < shape.ballCore) counts.blueClose++
            if (Math.abs(y - point.y) <= shape.gapRows) counts.blueSpots.push(x)
          }
          if (kind === 'core') counts.core++
          if (kind === 'fire' && Math.abs(x - point.x) <= shape.near && Math.abs(y - point.y) <= shape.near) counts.fireNear++
          if (kind === 'fire' && away) counts.fireAway++
        }
        const between = (x, counts) => (counts.bodyRight < point.x ? x > counts.bodyRight && x < point.x : x < counts.bodyLeft && x > point.x)
        const finishCounts = (counts) => {
          const gapBlue = counts.body ? counts.blueSpots.filter((x) => between(x, counts)).length : 0
          delete counts.blueSpots
          return { ...counts, gapBlue, reduced: reducedQuery.matches, at: Math.round(performance.now() - start) }
        }
        const sample = () => {
          const data = context.getImageData(0, top, canvas.width, bottom - top).data
          const counts = blank()
          for (let y = 0; y < bottom - top; y += shape.spacing) {
            for (let x = 0; x < canvas.width; x += shape.spacing) {
              const i = (y * canvas.width + x) * 4
              const colour = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
              if (rest.has(colour)) continue
              tally(counts, kinds.get(colour), x, y + top)
            }
          }
          return finishCounts(counts)
        }
        const step = () => {
          const counts = sample()
          recorded.push(counts)
          if (counts.body) seen = true
          quiet = seen && counts.lit === 0 ? quiet + 1 : 0
          const reducedFrames = recorded.filter((frame) => frame.reduced).length
          const windingUp = untilWindup && counts.body > 0 && counts.blue > 0 && counts.core < coreMin
          const finished = (quietFrames && quiet >= quietFrames) || (count && recorded.length >= count) || (afterReduced && reducedFrames >= afterReduced) || windingUp
          const late = performance.now() - start >= limit
          if (!finished && !late) return requestAnimationFrame(step)
          clearTimeout(guard)
          done({ frames: recorded, timedOut: !finished })
        }
        requestAnimationFrame(step)
      }),
    { point, colours: coloursFor(), shape, limit, slack: frameLimit(1), quietFrames, count, afterReduced, untilWindup, coreMin: CORE_MIN },
  )
}

export async function idleNow(page, point) {
  const { frames } = await idleFrames(page, point, { limit: frameLimit(1), count: 1 })
  return frames[0]
}

export function throwsIn(frames, { coreMin = CORE_MIN, joinFrames }) {
  const throws = []
  let quiet = Infinity
  frames.forEach((counts, index) => {
    if (counts.core < coreMin) {
      quiet++
      return
    }
    if (quiet > joinFrames) throws.push({ start: index, end: index })
    throws.at(-1).end = index
    quiet = 0
  })
  return throws
}
