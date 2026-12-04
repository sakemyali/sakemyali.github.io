import { OPERATIONS, operate, sorted } from './stacks.js';

function keyOf(a, b) {
  return `${a.join('')}|${b.join('')}`;
}

function pathTo(parents, key) {
  const moves = [];
  for (let step = parents.get(key); step; step = parents.get(step.from)) moves.push(step.command);
  return moves.reverse();
}

function expand(state, parents, next) {
  const from = keyOf(state.a, state.b);
  for (const command of OPERATIONS) {
    const stacks = operate(state.a, state.b, command);
    const key = keyOf(stacks.a, stacks.b);
    if (parents.has(key)) continue;
    parents.set(key, { from, command });
    if (sorted(stacks.a, stacks.b)) return key;
    next.push(stacks);
  }
  return null;
}

export function shortestMoves(initial) {
  if (sorted(initial)) return [];
  const parents = new Map([[keyOf(initial, []), null]]);
  let layer = [{ a: initial, b: [] }];
  while (layer.length) {
    const next = [];
    for (const state of layer) {
      const found = expand(state, parents, next);
      if (found) return pathTo(parents, found);
    }
    layer = next;
  }
  return null;
}
