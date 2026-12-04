import { DESCRIPTIONS, OPERATIONS } from './stacks.js';

export function moves(count) {
  return `${count} ${count === 1 ? 'move' : 'moves'}`;
}

export function describeOperation(command) {
  return DESCRIPTIONS[OPERATIONS.indexOf(command)];
}

function describeStack(name, stack) {
  if (!stack.length) return `Stack ${name} is empty.`;
  return `Stack ${name}, top first: ${stack.join(', ')}.`;
}

export function describeStacks(a, b) {
  return `${describeStack('A', a)} ${describeStack('B', b)}`;
}

export function outcomeLine(count, solverCount) {
  const difference = count - solverCount;
  if (difference < 0) return `Sorted in ${moves(count)}, ${-difference} fewer than the solver's ${solverCount}. You beat it.`;
  if (difference === 0) return `Sorted in ${moves(count)}, the same as the solver.`;
  return `Sorted in ${moves(count)}. The solver needs ${solverCount}, ${difference} fewer than you.`;
}

export function solverLine(game, solverCount) {
  if (game.attempt) return `The solver's answer: ${moves(solverCount)}. Your try before it: ${moves(game.attempt)}.`;
  return `The solver's answer: ${moves(solverCount)}.`;
}

function moveNote(note) {
  if (!note) return 'New shuffle.';
  if (note.startsWith('Undid')) return `${note}.`;
  return `${note}: ${describeOperation(note)}.`;
}

export function announcement(game, solverCount, isSorted) {
  if (game.playing) return `Playing the solver's answer, ${moves(solverCount)}.`;
  const stacks = describeStacks(game.a, game.b);
  if (game.program) return `${solverLine(game, solverCount)} ${stacks}`;
  if (isSorted) return `${moveNote(game.note)} ${stacks} ${outcomeLine(game.count, solverCount)}`;
  return `${moveNote(game.note)} ${stacks}`;
}
