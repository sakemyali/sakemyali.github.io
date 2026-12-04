import { cubicOut, fit } from '../../../lib/motion.js'
import { noise } from '../../../lab/engine/grid.js'
import { clipTo, plainRect } from '../scene.js'

const ROWS = 14
const COLUMNS = 4
const RISE = 6
const SHARE = 0.3

function readyImage(stage) {
  const image = stage.body.querySelector('img')
  return image && image.complete && image.naturalWidth ? image : null
}

function edges(start, length, count) {
  return Array.from({ length: count + 1 }, (_, index) => Math.round(start + (length * index) / count))
}

function bitmapWidth(image) {
  const name = new URL(image.currentSrc).pathname
  const entry = image.srcset.split(',').map((part) => part.trim().split(/\s+/)).find(([url]) => url === name)
  return entry ? parseInt(entry[1], 10) : image.naturalWidth
}

function blockAt(image, rect, xs, ys, column, row) {
  const scale = bitmapWidth(image) / rect.width
  const x = xs[column]
  const y = ys[row]
  const width = xs[column + 1] - x
  const height = ys[row + 1] - y
  const source = [(x - rect.left) * scale, (y - rect.top) * scale, width * scale, height * scale]
  return { source, x, y, width, height, order: row * COLUMNS + column + (noise(column, row) - 0.5) * 1.5 }
}

function timed(blocks, start, end, reverse) {
  const last = blocks.length - 1
  const span = (end - start) * (1 - SHARE)
  const ordered = [...blocks].sort((a, b) => (reverse ? b.order - a.order : a.order - b.order))
  return ordered.map((block, index) => ({ ...block, t0: start + (span * index) / last, t1: start + (span * index) / last + (end - start) * SHARE, reverse }))
}

export function setBlocks(stage, start, end, reverse) {
  const image = readyImage(stage)
  if (!image) return null
  const rect = plainRect(image)
  const xs = edges(rect.left, rect.width, COLUMNS)
  const ys = edges(rect.top, rect.height, ROWS)
  const blocks = []
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) blocks.push(blockAt(image, rect, xs, ys, column, row))
  }
  return { image, clip: stage.to, blocks: timed(blocks, start, end, reverse) }
}

function amountOf(block, t) {
  const progress = cubicOut(fit(t, block.t0, block.t1))
  return block.reverse ? 1 - progress : progress
}

function paintBlock(context, image, block, amount) {
  context.globalAlpha = amount
  context.drawImage(image, ...block.source, block.x, block.y + Math.round(RISE * (1 - amount)), block.width, block.height)
}

export function paintBlocks(context, plan, t) {
  if (!plan) return
  context.save()
  clipTo(context, plan.clip)
  context.imageSmoothingQuality = 'high'
  for (const block of plan.blocks) {
    const amount = amountOf(block, t)
    if (amount > 0.003) paintBlock(context, plan.image, block, amount)
  }
  context.restore()
}
