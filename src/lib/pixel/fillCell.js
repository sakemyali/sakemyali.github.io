export function fillCell(context, col, row, cell, colour) {
  context.fillStyle = colour
  context.fillRect(col * cell + 1, row * cell + 1, cell - 1, cell - 1)
}
