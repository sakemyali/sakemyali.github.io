import { BEAD_COLOURS, CHESS } from '../../src/lab/idle/colours.js'

const SPACING = 3

export const CHESS_COLOURS = { board: BEAD_COLOURS[CHESS.board - 1], ink: BEAD_COLOURS[CHESS.ink - 1] }

export function chessNow(page) {
  return page.evaluate(
    ({ colours, spacing }) => {
      const canvas = document.querySelector('canvas.page-grid')
      const data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data
      const board = parseInt(colours.board.slice(1), 16)
      const ink = parseInt(colours.ink.slice(1), 16)
      const counts = { board: 0, ink: 0, left: Infinity, right: -Infinity }
      for (let y = 0; y < canvas.height; y += spacing) {
        for (let x = 0; x < canvas.width; x += spacing) {
          const i = (y * canvas.width + x) * 4
          const colour = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
          if (colour !== board && colour !== ink) continue
          counts[colour === board ? 'board' : 'ink']++
          counts.left = Math.min(counts.left, x)
          counts.right = Math.max(counts.right, x)
        }
      }
      return counts
    },
    { colours: CHESS_COLOURS, spacing: SPACING },
  )
}
