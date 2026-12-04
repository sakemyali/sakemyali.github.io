const SIDES = { a: 0, b: 1 };
const SWAPS = { sa: ['a'], sb: ['b'], ss: ['a', 'b'] };
const ROTATES = { ra: ['a'], rb: ['b'], rr: ['a', 'b'] };
const REVERSES = { rra: ['a'], rrb: ['b'], rrr: ['a', 'b'] };
const PUSHES = { pa: ['b', 'a'], pb: ['a', 'b'] };

function mover(stacks, name, from, to, least = 2) {
  const stack = stacks[name];
  if (stack.length < least) return null;
  return { value: stack[from], from: { side: SIDES[name], index: from }, to: { side: SIDES[name], index: to } };
}

function pushMover(stacks, [source, target]) {
  const value = stacks[source][0];
  if (value === undefined) return null;
  return { value, from: { side: SIDES[source], index: 0 }, to: { side: SIDES[target], index: 0 } };
}

function sideMover(stacks, command, name) {
  const last = stacks[name].length - 1;
  if (SWAPS[command]) return mover(stacks, name, 0, 1);
  if (ROTATES[command]) return mover(stacks, name, 0, last);
  return mover(stacks, name, last, 0);
}

export function moversOf(stacks, command) {
  if (PUSHES[command]) return [pushMover(stacks, PUSHES[command])].filter(Boolean);
  const names = SWAPS[command] || ROTATES[command] || REVERSES[command] || [];
  return names.map((name) => sideMover(stacks, command, name)).filter(Boolean);
}
