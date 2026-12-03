export const OPERATIONS = ['sa', 'sb', 'ss', 'pa', 'pb', 'ra', 'rb', 'rr', 'rra', 'rrb', 'rrr'];
export const DESCRIPTIONS = ['Swap A', 'Swap B', 'Swap both', 'Push B to A', 'Push A to B', 'Rotate A', 'Rotate B', 'Rotate both', 'Reverse rotate A', 'Reverse rotate B', 'Reverse rotate both'];

export function sorted(a, b = []) {
  return b.length === 0 && a.every((value, index) => index === 0 || a[index - 1] < value);
}

function swapTop(stack) {
  if (stack.length > 1) [stack[0], stack[1]] = [stack[1], stack[0]];
}

function rotate(stack) {
  if (stack.length > 1) stack.push(stack.shift());
}

function reverseRotate(stack) {
  if (stack.length > 1) stack.unshift(stack.pop());
}

export function operate(a, b, command) {
  const nextA = [...a];
  const nextB = [...b];
  if (command === 'sa' || command === 'ss') swapTop(nextA);
  if (command === 'sb' || command === 'ss') swapTop(nextB);
  if (command === 'pa' && nextB.length) nextA.unshift(nextB.shift());
  if (command === 'pb' && nextA.length) nextB.unshift(nextA.shift());
  if (command === 'ra' || command === 'rr') rotate(nextA);
  if (command === 'rb' || command === 'rr') rotate(nextB);
  if (command === 'rra' || command === 'rrr') reverseRotate(nextA);
  if (command === 'rrb' || command === 'rrr') reverseRotate(nextB);
  return { a: nextA, b: nextB };
}
