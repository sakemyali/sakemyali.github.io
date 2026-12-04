const SWAPS = { sa: ['a'], sb: ['b'], ss: ['a', 'b'] }
const ROTATES = { ra: ['a'], rb: ['b'], rr: ['a', 'b'] }
const REVERSES = { rra: ['a'], rrb: ['b'], rrr: ['a', 'b'] }
const PUSHES = { pa: 'b', pb: 'a' }

function topTwo(stack) {
  return stack.slice(0, 2)
}

function top(stack) {
  return stack.slice(0, 1)
}

function bottom(stack) {
  return stack.slice(-1)
}

export function movedValues(stacks, command) {
  if (SWAPS[command]) return SWAPS[command].flatMap((side) => topTwo(stacks[side]))
  if (ROTATES[command]) return ROTATES[command].flatMap((side) => top(stacks[side]))
  if (REVERSES[command]) return REVERSES[command].flatMap((side) => bottom(stacks[side]))
  return top(stacks[PUSHES[command]])
}

export function eachSlot(stacks, visit) {
  for (const side of ['a', 'b']) stacks[side].forEach((value, index) => visit(value, side, index))
}
