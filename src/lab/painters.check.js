import { PAINTERS } from './painters.js'

const SIZES = [
  [56, 33],
  [40, 24],
  [20, 14],
  [16, 12],
  [12, 9],
]
const failures = []

for (const [name, paint] of Object.entries(PAINTERS)) {
  for (const [cols, rows] of SIZES) {
    const seen = new Set()
    for (const t of [0, 3.7, 12.4]) {
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const v = paint(col, row, cols, rows, t)
          if (!Number.isInteger(v) || v < 0 || v > 4) failures.push(`${name} ${cols}x${rows} (${col},${row}) t=${t}: ${v}`)
          seen.add(v)
        }
      }
    }
    if (!seen.has(4) || seen.size < 3) failures.push(`${name} ${cols}x${rows}: tones used ${[...seen].sort().join(',')}`)
  }
}

if (failures.length) {
  console.error(failures.slice(0, 20).join('\n'))
  throw new Error(`${failures.length} painter checks failed`)
}
console.log(`painters ok: ${Object.keys(PAINTERS).length} painters x ${SIZES.length} sizes x 3 times, values within 0..4`)
