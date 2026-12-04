import { frameLimit, frames } from './site.js'

export function litPixels(page, box) {
  return page.evaluate(([x, y, width, height]) => {
    const canvas = document.querySelector('canvas.page-grid')
    const left = Math.max(0, Math.round(x))
    const top = Math.max(0, Math.round(y))
    const right = Math.min(canvas.width, Math.round(x + width))
    const bottom = Math.min(canvas.height, Math.round(y + height))
    if (right <= left || bottom <= top) return 0
    const data = canvas.getContext('2d').getImageData(left, top, right - left, bottom - top).data
    const isRest = (i) =>
      (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255) || (data[i] === 250 && data[i + 1] === 250 && data[i + 2] === 248)
    let lit = 0
    for (let i = 0; i < data.length; i += 4) if (!isRest(i)) lit++
    return lit
  }, box)
}

export function litMap(page, spacing) {
  return page.evaluate((gap) => {
    const canvas = document.querySelector('canvas.page-grid')
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    const isRest = (i) =>
      (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255) || (data[i] === 250 && data[i + 1] === 250 && data[i + 2] === 248)
    const map = []
    for (let y = 0; y < canvas.height; y += gap) {
      for (let x = 0; x < canvas.width; x += gap) map.push(isRest((y * canvas.width + x) * 4) ? 0 : 1)
    }
    return map
  }, spacing)
}

export function litHash(page, spacing) {
  return page.evaluate((gap) => {
    const canvas = document.querySelector('canvas.page-grid')
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    let hash = 0
    for (let y = 0; y < canvas.height; y += gap) {
      for (let x = 0; x < canvas.width; x += gap) {
        const i = (y * canvas.width + x) * 4
        const rest = (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255) || (data[i] === 250 && data[i + 1] === 250 && data[i + 2] === 248)
        hash = (hash * 31 + (rest ? 1 : 2) + x * 7 + y * 13) | 0
      }
    }
    return hash
  }, spacing)
}

export function litFootprint(page, spacing, frameCount) {
  return page.evaluate(
    ({ gap, count, limit }) =>
      new Promise((done, fail) => {
        const canvas = document.querySelector('canvas.page-grid')
        const context = canvas.getContext('2d')
        const footprint = []
        let left = count
        const timer = setTimeout(() => fail(new Error(`${count} frames did not arrive within ${limit} ms`)), limit)
        const isRest = (data, i) =>
          (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255) || (data[i] === 250 && data[i + 1] === 250 && data[i + 2] === 248)
        const sample = () => {
          const data = context.getImageData(0, 0, canvas.width, canvas.height).data
          let index = 0
          for (let y = 0; y < canvas.height; y += gap) {
            for (let x = 0; x < canvas.width; x += gap) {
              footprint[index] = isRest(data, (y * canvas.width + x) * 4) ? footprint[index] || 0 : 1
              index++
            }
          }
          left -= 1
          if (left > 0) return requestAnimationFrame(sample)
          clearTimeout(timer)
          done(footprint)
        }
        requestAnimationFrame(sample)
      }),
    { gap: spacing, count: frameCount, limit: frameLimit(frameCount) },
  )
}

export function mostLitInFrames(page, box, frameCount) {
  return page.evaluate(
    ({ area: [x, y, width, height], count, limit }) =>
      new Promise((done, fail) => {
        const canvas = document.querySelector('canvas.page-grid')
        const context = canvas.getContext('2d')
        const timer = setTimeout(() => fail(new Error(`${count} frames did not arrive within ${limit} ms`)), limit)
        const isRest = (data, i) =>
          (data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255) || (data[i] === 250 && data[i + 1] === 250 && data[i + 2] === 248)
        const litNow = () => {
          const left = Math.max(0, Math.round(x))
          const top = Math.max(0, Math.round(y))
          const right = Math.min(canvas.width, Math.round(x + width))
          const bottom = Math.min(canvas.height, Math.round(y + height))
          if (right <= left || bottom <= top) return 0
          const data = context.getImageData(left, top, right - left, bottom - top).data
          let lit = 0
          for (let i = 0; i < data.length; i += 4) if (!isRest(data, i)) lit++
          return lit
        }
        let most = 0
        let remaining = count
        const sample = () => {
          most = Math.max(most, litNow())
          remaining -= 1
          if (remaining > 0) return requestAnimationFrame(sample)
          clearTimeout(timer)
          done(most)
        }
        requestAnimationFrame(sample)
      }),
    { area: box, count: frameCount, limit: frameLimit(frameCount) },
  )
}

export function clearAbove(map, spacing, width, top) {
  const perRow = Math.ceil(width / spacing)
  return map.map((lit, index) => (Math.floor(index / perRow) * spacing < top ? 0 : lit))
}

export function newlyLit(before, after) {
  return after.map((lit, index) => (lit && !before[index] ? 1 : 0))
}

export function overlap(first, second) {
  let both = 0
  let either = 0
  for (let index = 0; index < first.length; index++) {
    if (first[index] || second[index]) either++
    if (first[index] && second[index]) both++
  }
  return either ? both / either : 0
}

export function litIn(page, box) {
  return () => litPixels(page, box)
}

export async function mostLitOverFrames(page, read, count) {
  let most = 0
  for (let k = 0; k < count; k++) {
    await frames(page, 1)
    most = Math.max(most, await read())
  }
  return most
}

export async function mostLitFor(page, read, milliseconds) {
  const start = Date.now()
  let most = 0
  while (Date.now() - start < milliseconds) {
    await frames(page, 1)
    most = Math.max(most, await read())
  }
  return most
}

export async function framesUntilClear(page, read, limit) {
  for (let k = 1; k <= limit; k++) {
    await frames(page, 1)
    if ((await read()) === 0) return k
  }
  return -1
}

export async function pressHoldRelease(page, point, holdFrames) {
  await page.mouse.move(point.x, point.y)
  await page.mouse.down()
  await frames(page, holdFrames)
  await page.mouse.up()
}

export function coloursOverFrames(page, spacing, frameCount) {
  return page.evaluate(
    ({ gap, count, limit }) =>
      new Promise((done, fail) => {
        const canvas = document.querySelector('canvas.page-grid')
        const context = canvas.getContext('2d')
        const seen = new Set()
        let left = count
        const timer = setTimeout(() => fail(new Error(`${count} frames did not arrive within ${limit} ms`)), limit)
        const hex = (data, i) => `#${[data[i], data[i + 1], data[i + 2]].map((value) => value.toString(16).padStart(2, '0')).join('')}`
        const sample = () => {
          const data = context.getImageData(0, 0, canvas.width, canvas.height).data
          for (let y = 0; y < canvas.height; y += gap) {
            for (let x = 0; x < canvas.width; x += gap) seen.add(hex(data, (y * canvas.width + x) * 4))
          }
          left -= 1
          if (left > 0) return requestAnimationFrame(sample)
          clearTimeout(timer)
          done([...seen])
        }
        requestAnimationFrame(sample)
      }),
    { gap: spacing, count: frameCount, limit: frameLimit(frameCount) },
  )
}
