function swapTop(stack) {
  if (stack.length < 2) return stack
  return [stack[1], stack[0], ...stack.slice(2)]
}

function rotate(stack) {
  if (stack.length < 2) return stack
  return [...stack.slice(1), stack[0]]
}

function reverseRotate(stack) {
  if (stack.length < 2) return stack
  return [stack.at(-1), ...stack.slice(0, -1)]
}

function pushTop(from, to) {
  if (!from.length) return { from, to }
  return { from: from.slice(1), to: [from[0], ...to] }
}

function pushToA({ a, b }) {
  const moved = pushTop(b, a)
  return { a: moved.to, b: moved.from }
}

function pushToB({ a, b }) {
  const moved = pushTop(a, b)
  return { a: moved.from, b: moved.to }
}

export const OPERATIONS = {
  sa: ({ a, b }) => ({ a: swapTop(a), b }),
  sb: ({ a, b }) => ({ a, b: swapTop(b) }),
  ss: ({ a, b }) => ({ a: swapTop(a), b: swapTop(b) }),
  pa: pushToA,
  pb: pushToB,
  ra: ({ a, b }) => ({ a: rotate(a), b }),
  rb: ({ a, b }) => ({ a, b: rotate(b) }),
  rr: ({ a, b }) => ({ a: rotate(a), b: rotate(b) }),
  rra: ({ a, b }) => ({ a: reverseRotate(a), b }),
  rrb: ({ a, b }) => ({ a, b: reverseRotate(b) }),
  rrr: ({ a, b }) => ({ a: reverseRotate(a), b: reverseRotate(b) }),
}

function smallestFirst(stack) {
  const index = stack.indexOf(Math.min(...stack))
  if (index <= stack.length / 2) return Array(index).fill('ra')
  return Array(stack.length - index).fill('rra')
}

export function selectionSort(stacks) {
  const commands = []
  let state = stacks
  while (state.a.length) {
    for (const command of [...smallestFirst(state.a), 'pb']) {
      commands.push(command)
      state = OPERATIONS[command](state)
    }
  }
  return [...commands, ...state.b.map(() => 'pa')]
}

export function isSorted(stacks) {
  return stacks.b.length === 0 && stacks.a.every((value, index) => index === 0 || stacks.a[index - 1] < value)
}
