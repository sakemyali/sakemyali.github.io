import { clamp, smoothstep } from '../../../lib/motion.js'
import { insertionPoint, typedCount } from '../text.js'

export function drawTyping(context, typing, t) {
  if (!typing.on || t < typing.t0) return
  const remaining = 1 - smoothstep(typing.until, typing.until + 0.15, t)
  if (remaining <= 0) return
  context.textBaseline = 'alphabetic'
  drawTypedChars(context, typing, t, remaining)
  drawCaret(context, typing, t)
}

function drawTypedChars(context, typing, t, remaining) {
  typing.chars.forEach((char, index) => {
    const alpha = clamp((t - typing.at[index]) / 0.05) * remaining
    if (alpha <= 0) return
    context.globalAlpha = alpha
    context.font = char.font
    context.fillStyle = char.color
    const place = typing.live[index]
    context.fillText(char.ch, place.x, place.y + place.base)
  })
}

function caretBlink(typing, t) {
  if (t <= typing.end) return 1
  return Math.floor((t - typing.end) / 0.25) % 2 ? 0 : 1
}

function drawCaret(context, typing, t) {
  const restEnd = typing.end + typing.rest
  const alpha = caretBlink(typing, t) * (1 - smoothstep(restEnd, restEnd + 0.1, t))
  if (alpha <= 0.003) return
  const at = insertionPoint(typing, typedCount(typing, t))
  context.globalAlpha = alpha
  context.fillStyle = typing.colour
  context.fillRect(Math.round(at.x), Math.round(at.y), 2, Math.round(at.h))
}
