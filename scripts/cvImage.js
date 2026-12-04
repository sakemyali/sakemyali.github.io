import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const SOURCE = new URL('../public/cv.pdf', import.meta.url)
const STAMP = new URL('./cvImage.json', import.meta.url)
const FONTS = fileURLToPath(new URL('../node_modules/pdfjs-dist/standard_fonts/', import.meta.url))
const CSS_PER_POINT = 96 / 72
const QUALITY = 60
const IMAGES = [
  { density: 2, target: new URL('../public/cv.avif', import.meta.url) },
  { density: 1, target: new URL('../public/cv-816.avif', import.meta.url) },
]

async function firstPage(data) {
  const pdf = await getDocument({ data: new Uint8Array(data), standardFontDataUrl: FONTS, isEvalSupported: false }).promise
  return { pdf, page: await pdf.getPage(1) }
}

async function renderPage(pdf, page, density) {
  const viewport = page.getViewport({ scale: CSS_PER_POINT * density })
  const { canvas, context } = pdf.canvasFactory.create(Math.round(viewport.width), Math.round(viewport.height))
  context.fillStyle = '#FFFFFF'
  context.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvas, canvasContext: context, viewport }).promise
  return canvas
}

async function writeImage(pdf, page, { density, target }) {
  const canvas = await renderPage(pdf, page, density)
  const image = canvas.toBuffer('image/avif', QUALITY)
  await writeFile(target, image)
  console.log(`${fileURLToPath(target)} ${canvas.width}x${canvas.height} ${(image.length / 1024).toFixed(1)} kB`)
}

function pdfHash(data) {
  return createHash('sha256').update(data).digest('hex')
}

async function main() {
  const data = await readFile(SOURCE)
  const { pdf, page } = await firstPage(data)
  for (const image of IMAGES) await writeImage(pdf, page, image)
  await writeFile(STAMP, `${JSON.stringify({ pdf: pdfHash(data) }, null, 2)}\n`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
