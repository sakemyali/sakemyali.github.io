import { operate, sorted } from './stacks.js';

function isForward(index, length) {
  return index <= Math.floor(length / 2);
}

function emit(machine, command) {
  const next = operate(machine.a, machine.b, command);
  machine.a = next.a;
  machine.b = next.b;
  machine.moves.push(command);
}

function bringToTop(machine, name, value) {
  const stack = machine[name];
  const command = isForward(stack.indexOf(value), stack.length) ? `r${name}` : `rr${name}`;
  while (machine[name][0] !== value) emit(machine, command);
}

function pushDownToThree(machine) {
  if (machine.a.length !== 5) {
    while (machine.a.length > 3) emit(machine, 'pb');
    return;
  }
  while (machine.a.length > 3) {
    bringToTop(machine, 'a', Math.min(...machine.a));
    emit(machine, 'pb');
  }
}

function sortThree(machine) {
  const highest = Math.max(...machine.a);
  if (machine.a[0] === highest) emit(machine, 'ra');
  else if (machine.a[1] === highest) emit(machine, 'rra');
  if (machine.a[0] > machine.a[1]) emit(machine, 'sa');
}

function insertionCost(a, b, value, index) {
  const larger = a.filter((candidate) => candidate > value);
  const target = Math.min(...(larger.length ? larger : a));
  const targetIndex = a.indexOf(target);
  const upB = isForward(index, b.length);
  const upA = isForward(targetIndex, a.length);
  const cost = (upB ? index : b.length - index) + (upA ? targetIndex : a.length - targetIndex);
  return { value, target, upA, upB, cost };
}

function cheapestInsertion({ a, b }) {
  let cheapest;
  b.forEach((value, index) => {
    const candidate = insertionCost(a, b, value, index);
    if (!cheapest || candidate.cost < cheapest.cost) cheapest = candidate;
  });
  return cheapest;
}

function insertCheapest(machine) {
  const cheapest = cheapestInsertion(machine);
  if (cheapest.upA === cheapest.upB) {
    const command = cheapest.upA ? 'rr' : 'rrr';
    while (machine.a[0] !== cheapest.target && machine.b[0] !== cheapest.value) emit(machine, command);
  }
  bringToTop(machine, 'b', cheapest.value);
  bringToTop(machine, 'a', cheapest.target);
  emit(machine, 'pa');
}

export function programMoves(input) {
  const machine = { a: [...input], b: [], moves: [] };
  if (sorted(machine.a)) return machine.moves;
  if (machine.a.length === 2) {
    emit(machine, 'sa');
    return machine.moves;
  }
  pushDownToThree(machine);
  sortThree(machine);
  while (machine.b.length) insertCheapest(machine);
  bringToTop(machine, 'a', Math.min(...machine.a));
  return machine.moves;
}
