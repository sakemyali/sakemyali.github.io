export const GOAL = 'Put stack A in order, smallest on top, with B empty, in as few moves as you can.';

const SHORT = {
  sa: 'swap top two',
  sb: 'swap top two',
  ss: 'sa and sb',
  pa: 'B top onto A',
  pb: 'A top onto B',
  ra: 'top to bottom',
  rb: 'top to bottom',
  rr: 'ra and rb',
  rra: 'bottom to top',
  rrb: 'bottom to top',
  rrr: 'rra and rrb',
};

const LONG = {
  sa: 'swap the top two of A',
  sb: 'swap the top two of B',
  ss: 'swap the top two of both stacks',
  pa: 'push the top of B onto A',
  pb: 'push the top of A onto B',
  ra: 'rotate A, the top goes to the bottom',
  rb: 'rotate B, the top goes to the bottom',
  rr: 'rotate both, each top goes to the bottom',
  rra: 'reverse rotate A, the bottom comes to the top',
  rrb: 'reverse rotate B, the bottom comes to the top',
  rrr: 'reverse rotate both, each bottom comes to the top',
};

export function shortName(command) {
  return SHORT[command];
}

export function describeOperation(command) {
  return LONG[command];
}

export function moves(count) {
  return `${count} ${count === 1 ? 'move' : 'moves'}`;
}

function describeStack(name, stack) {
  if (!stack.length) return `Stack ${name} is empty.`;
  return `Stack ${name}, top first: ${stack.join(', ')}.`;
}

export function describeStacks(a, b) {
  return `${describeStack('A', a)} ${describeStack('B', b)}`;
}

export function targetName(target) {
  return target?.kind === 'solver' ? 'Solver' : 'Fewest';
}

export function watchName(target) {
  return target?.kind === 'solver' ? 'Watch the solver' : 'Show the shortest';
}

export function outcomeLine(count, target) {
  const done = `Sorted in ${moves(count)}`;
  if (!target) return `${done}.`;
  const total = target.moves.length;
  if (target.kind === 'fewest') return count === total ? `${done}, the fewest possible.` : `${done}. The fewest for this shuffle is ${total}.`;
  if (count < total) return `${done}, fewer than the solver's ${total}.`;
  if (count === total) return `${done}, level with the solver.`;
  return `${done}. The solver took ${total}.`;
}

function answerName(target) {
  return target.kind === 'solver' ? "The solver's answer, built for long lists" : 'The shortest answer';
}

export function solverLine(game, target) {
  const attempt = game.own?.count;
  const answer = `${answerName(target)}: ${moves(target.moves.length)}.`;
  return attempt ? `${answer} Your try before it: ${moves(attempt)}.` : answer;
}

function moveNote(note) {
  if (!note) return 'New shuffle.';
  if (note.startsWith('Undid')) return `${note}.`;
  return `${note}: ${describeOperation(note)}.`;
}

export function announcement(game, target, isSorted) {
  if (!target) return isSorted ? `${moveNote(game.note)} ${describeStacks(game.a, game.b)} ${outcomeLine(game.count, null)}` : describeStacks(game.a, game.b);
  if (game.playing) return `Playing ${answerName(target).toLowerCase()}, ${moves(target.moves.length)}.`;
  const stacks = describeStacks(game.a, game.b);
  if (game.program && isSorted) return `${solverLine(game, target)} ${stacks}`;
  if (game.program) return `Solver paused after ${moves(game.index)}. ${moveNote(game.note)} ${stacks}`;
  if (isSorted) return `${moveNote(game.note)} ${stacks} ${outcomeLine(game.count, target)}`;
  return `${moveNote(game.note)} ${stacks}`;
}
