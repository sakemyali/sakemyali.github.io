export function cellHash(col, row) {
  const value = Math.sin(col * 91.7 + row * 47.3) * 24634.6345
  return value - Math.floor(value)
}
