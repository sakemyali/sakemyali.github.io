import { matchCanvasSize } from './canvasSize.js'

const BLOCK = 14
const REACH = 0.62
const REROLL = 90
const MIN_ALPHA = 8
const MEDIA = 'img, video, canvas:not(.crumble):not(.notch-cells)'

function hash(column, row, generation) {
  let mixed = (Math.imul(column, 374761393) + Math.imul(row, 668265263) + Math.imul(generation, 1442695041)) | 0
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177)
  mixed ^= mixed >>> 16
  return (mixed >>> 0) / 4294967296
}

function intrinsicSize(media) {
  if (media instanceof HTMLImageElement) return [media.naturalWidth, media.naturalHeight]
  if (media instanceof HTMLVideoElement) return [media.videoWidth, media.videoHeight]
  return [media.width, media.height]
}

export function createCrumble(box, overlay) {
  const sample = document.createElement('canvas')
  const crumble = {
    box,
    overlay,
    context: overlay.getContext('2d'),
    sample,
    sampleContext: sample.getContext('2d', { willReadFrequently: true }),
    frame: 0,
    draw: null,
  }
  crumble.draw = (now) => drawCrumble(crumble, now)
  return crumble
}

function sampleMedia(crumble, media, rect, cols, rows) {
  const [mediaWidth, mediaHeight] = intrinsicSize(media)
  if (!mediaWidth || !mediaHeight) return null
  const { sample, sampleContext } = crumble
  if (sample.width !== cols || sample.height !== rows) {
    sample.width = cols
    sample.height = rows
  }
  const mediaRect = media.getBoundingClientRect()
  const scale = Math.max(mediaRect.width / mediaWidth, mediaRect.height / mediaHeight)
  const sourceWidth = mediaRect.width / scale
  const sourceHeight = mediaRect.height / scale
  sampleContext.imageSmoothingQuality = 'high'
  sampleContext.clearRect(0, 0, cols, rows)
  try {
    sampleContext.drawImage(
      media,
      (mediaWidth - sourceWidth) / 2,
      (mediaHeight - sourceHeight) / 2,
      sourceWidth,
      sourceHeight,
      (mediaRect.left - rect.left) / BLOCK,
      (mediaRect.top - rect.top) / BLOCK,
      mediaRect.width / BLOCK,
      mediaRect.height / BLOCK,
    )
    return sampleContext.getImageData(0, 0, cols, rows).data
  } catch {
    return null
  }
}

function paintBlocks(context, pixels, cols, rows, now) {
  const reach = REACH * Math.min(cols, rows)
  const generation = Math.floor(now / REROLL)
  for (let j = 0; j < rows; j++) {
    const edgeY = Math.min(j, rows - 1 - j)
    for (let i = 0; i < cols; i++) {
      const distance = Math.hypot(Math.min(i, cols - 1 - i), edgeY)
      if (distance >= reach) continue
      const chance = (1 - distance / reach) ** 2
      if (hash(i, j, generation) >= chance) continue
      const offset = (j * cols + i) * 4
      const alpha = pixels[offset + 3]
      if (alpha < MIN_ALPHA) continue
      context.fillStyle = `rgba(${pixels[offset]}, ${pixels[offset + 1]}, ${pixels[offset + 2]}, ${(alpha / 255).toFixed(3)})`
      context.fillRect(i * BLOCK, j * BLOCK, BLOCK - 1, BLOCK - 1)
    }
  }
}

function drawCrumble(crumble, now) {
  crumble.frame = requestAnimationFrame(crumble.draw)
  const { box, overlay, context } = crumble
  const rect = box.getBoundingClientRect()
  const dpr = matchCanvasSize(overlay, rect)
  context.setTransform(dpr, 0, 0, dpr, 0, 0)
  context.clearRect(0, 0, rect.width, rect.height)
  const cols = Math.floor(rect.width / BLOCK)
  const rows = Math.floor(rect.height / BLOCK)
  const media = box.querySelector(MEDIA)
  if (!cols || !rows || !media) return
  const pixels = sampleMedia(crumble, media, rect, cols, rows)
  if (!pixels) return
  paintBlocks(context, pixels, cols, rows, now)
}

export function startCrumble(crumble) {
  crumble.frame = requestAnimationFrame(crumble.draw)
}

export function stopCrumble(crumble) {
  const { context, overlay } = crumble
  cancelAnimationFrame(crumble.frame)
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.clearRect(0, 0, overlay.width, overlay.height)
}
