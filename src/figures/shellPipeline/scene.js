import { HEREDOC_FILE } from './simulate.js';

export const STEP_MS = 70;
export const HOLD_STEPS = 30;
const FORK_GAP = 2;
const DROP = 2;
const SLIDE = 3;
const STATUS_SPEED = 2;
const FADE_CELLS = 3;
const MOST_BYTES = 48;

const SHAPES = {
  hero: { shellTop: 3, shellH: 5, shellW: 12, childTop: 13, childH: 6, childW: 8, fileH: 3, fileGap: 2, maxGap: 12 },
  mini: { shellTop: 2, shellH: 3, shellW: 8, childTop: 8, childH: 4, childW: 6, fileH: 2, fileGap: 2, maxGap: 8 },
};

function slots(count, cols, shape) {
  let width = shape.childW;
  const gapFor = (size) => (count > 1 ? Math.floor((cols - 2 - count * size) / (count - 1)) : 0);
  let gap = gapFor(width);
  while (count > 1 && gap < 1 && width > 2) {
    width -= 1;
    gap = gapFor(width);
  }
  gap = count > 1 ? Math.max(0, Math.min(shape.maxGap, gap)) : 0;
  const left = Math.max(0, Math.floor((cols - (count * width + (count - 1) * gap)) / 2));
  return Array.from({ length: count }, (_, index) => ({ x: left + index * (width + gap), w: width }));
}

function line(from, to, fixed, vertical) {
  const cells = [];
  const direction = to >= from ? 1 : -1;
  for (let at = from; direction > 0 ? at <= to : at >= to; at += direction) cells.push(vertical ? [fixed, at] : [at, fixed]);
  return cells;
}

export function makeStream(path, text, start, end) {
  const chars = Array.from(text);
  const shown = chars.slice(0, MOST_BYTES);
  const span = Math.max(shown.length, end - start);
  const emits = shown.map((_, index) => start + Math.floor((index * span) / shown.length));
  const last = shown.length ? emits.at(-1) + path.length : start;
  return { path, chars: shown, total: chars.length, emits, start, last };
}

export function bytesInFlight(stream, step) {
  const cells = [];
  stream.emits.forEach((emit, index) => {
    const at = step - emit;
    if (at >= 0 && at < stream.path.length) cells.push({ cell: stream.path[at], char: stream.chars[index] });
  });
  return cells;
}

export function arrivedShare(stream, step) {
  if (!stream.chars.length) return step >= stream.start ? 1 : 0;
  return stream.emits.filter((emit) => emit + stream.path.length <= step).length / stream.chars.length;
}

function startBlock(shell, box) {
  return { x: shell.x + Math.floor((shell.w - box.w) / 2), y: shell.y + Math.max(0, shell.h - box.h) };
}

function makeMove(from, to, start) {
  const fall = Math.ceil(Math.max(0, to.y - from.y) / DROP);
  return { from, to, start, fall, arrive: start + fall + Math.ceil(Math.abs(to.x - from.x) / SLIDE) };
}

export function placeAt(move, step) {
  if (step < move.start) return null;
  const elapsed = step - move.start;
  const y = Math.min(move.to.y, move.from.y + elapsed * DROP);
  if (elapsed <= move.fall) return { x: move.from.x, y };
  const across = Math.min(Math.abs(move.to.x - move.from.x), (elapsed - move.fall) * SLIDE);
  return { x: move.from.x + Math.sign(move.to.x - move.from.x) * across, y: move.to.y };
}

function programName(child) {
  return child.path ? child.path.slice(child.path.lastIndexOf('/') + 1) : '';
}

export function readsInput(child) {
  const name = programName(child);
  if (child.kind !== 'program') return false;
  if (name === 'cat') return child.argv.length === 1 || child.argv.includes('-');
  return name === 'wc' || name === 'rev' || name === 'tr';
}

function placeHeredocs(run, scene, places, step) {
  let at = step;
  for (const heredoc of run.heredocs) {
    const slot = places[heredoc.command];
    const buffer = { x: slot.x, y: scene.fileTop[0], w: Math.min(3, slot.w - 2), h: scene.shape.fileH };
    const box = { x: slot.x, y: scene.fileTop[1], w: 3, h: scene.shape.fileH };
    const move = makeMove(startBlock(scene.shell, box), box, at);
    const stream = makeStream(line(box.y - 1, buffer.y + buffer.h, slot.x + 1, true), heredoc.body, move.arrive + 1, move.arrive + 1);
    const exit = Math.max(stream.last, move.arrive + 1) + 1;
    scene.files.push({ block: buffer, name: HEREDOC_FILE, fills: [stream], label: false, command: heredoc.command });
    scene.heredocs.push({ box, move, exit, heredoc, stream });
    at = exit + 1;
  }
  return at;
}

function fileBlock(scene, command, name, x, row, w) {
  const existing = scene.files.find((file) => file.command === command && file.block.y === row && file.block.x === x);
  if (existing) return existing;
  const file = { block: { x, y: row, w, h: scene.shape.fileH }, name, fills: [], label: true, command };
  scene.files.push(file);
  return file;
}

function inputOf(child, box, scene, begin, previous, reads) {
  const input = child.fds[0];
  if (input.kind === 'pipe') {
    const stream = previous.writesPipe ? previous.out : null;
    const first = stream?.chars.length ? stream.emits[0] + stream.path.length : previous.exit;
    return { first, end: Math.max(stream ? stream.last : 0, previous.exit) };
  }
  if (input.kind !== 'file' && input.kind !== 'heredoc') return { first: begin, end: begin };
  const file = fileBlock(scene, child.index, input.name, box.x, scene.fileTop[0], Math.min(3, box.w - 2));
  if (input.kind === 'file') file.stored = true;
  if (!reads) return { first: begin, end: begin };
  const stream = makeStream(line(file.block.y - 1, box.y + box.h, box.x + 1, true), child.input, begin, begin);
  scene.reads.push(stream);
  return { first: stream.chars.length ? stream.emits[0] + stream.path.length : begin, end: stream.last };
}

function outputPath(child, box, next, scene, hasInputBlock) {
  const output = child.fds[1];
  const column = box.x + box.w - 2;
  if (output.kind === 'pipe') return { path: line(box.x + box.w, next.x - 1, box.y + Math.floor(box.h / 2), false), writesPipe: true };
  if (output.kind === 'file') {
    const file = fileBlock(scene, child.index, output.name, column - 1, scene.fileTop[hasInputBlock ? 1 : 0], 3);
    return { path: line(box.y + box.h, file.block.y - 1, column, true), file };
  }
  return { path: line(box.y + box.h, scene.strip.y - 1, column, true), terminal: true };
}

export function tetherOf(box, shell) {
  const column = box.x + Math.floor(box.w / 2);
  const bus = shell.y + shell.h + 1;
  const centre = shell.x + Math.floor(shell.w / 2);
  return [...line(box.y - 1, bus, column, true), ...line(column, centre, bus, false).slice(1), [centre, bus - 1]];
}

function statusPath(box, shell, last) {
  const tether = tetherOf(box, shell);
  if (last) return [...tether, [shell.x + Math.floor(shell.w / 2), shell.y + shell.h - 2]];
  return tether.slice(0, Math.max(FADE_CELLS, Math.floor(tether.length / 2)));
}

function placeChildren(run, scene, places, step) {
  const boxes = run.children.map((child, index) => ({ x: places[index].x, y: scene.shape.childTop, w: places[index].w, h: scene.shape.childH }));
  const moves = boxes.map((box, index) => makeMove(startBlock(scene.shell, box), box, step + index * FORK_GAP));
  const begin = Math.max(...moves.map((move) => move.arrive)) + 1;
  let previous = null;
  run.children.forEach((child, index) => {
    const box = boxes[index];
    const reads = readsInput(child);
    const input = inputOf(child, box, scene, begin, previous, reads);
    const hasInputBlock = child.fds[0].kind === 'file' || child.fds[0].kind === 'heredoc';
    const target = outputPath(child, box, boxes[index + 1], scene, hasInputBlock);
    const ran = child.kind === 'program' || child.kind === 'builtin';
    const startOut = !ran ? begin : reads ? (programName(child) === 'wc' ? input.end : input.first) : begin + 1;
    const endOut = Math.max(startOut + Array.from(child.output).length, reads ? input.end + 1 : 0);
    const out = makeStream(target.path, ran ? child.output : '', startOut, endOut);
    if (target.file) target.file.fills.push(out);
    const exit = (ran ? Math.max(endOut, startOut) : begin + 2) + 1;
    previous = { out, exit, writesPipe: Boolean(target.writesPipe) };
    scene.children.push({ child, box, move: moves[index], out, exit, terminal: target.terminal, pipe: target.writesPipe ? run.pipes[index] : null });
  });
  run.pipes.forEach((pipe, index) => {
    const from = boxes[index];
    scene.pipes.push({ pipe, cells: line(from.x + from.w, boxes[index + 1].x - 1, from.y + Math.floor(from.h / 2), false), stream: scene.children[index].pipe ? scene.children[index].out : null });
  });
  const exits = scene.children.map((item) => item.exit);
  scene.children.forEach((item, index) => {
    const last = index === scene.children.length - 1;
    scene.statuses.push({ status: item.child.status, start: item.exit, path: statusPath(item.box, scene.shell, last), reaches: last });
  });
  const arrival = scene.statuses.at(-1);
  scene.statusAt = arrival.start + Math.ceil(arrival.path.length / STATUS_SPEED);
  return Math.max(scene.statusAt, ...exits, ...scene.children.map((item) => item.out.last));
}

export function statusCell(status, step) {
  const travelled = (step - status.start) * STATUS_SPEED;
  if (travelled < 0) return null;
  if (!status.reaches && travelled >= status.path.length) return null;
  const index = Math.min(status.path.length - 1, travelled);
  return { cell: status.path[index], fading: status.reaches ? 0 : index / status.path.length };
}

function fileRows(shape) {
  const first = shape.childTop + shape.childH + shape.fileGap;
  return [first, first + shape.fileH + shape.fileGap];
}

function fileDepth(run) {
  const both = run.children.some((child) => (child.fds[0].kind === 'file' || child.fds[0].kind === 'heredoc') && child.fds[1].kind === 'file');
  if (run.heredocs.length || both) return 2;
  return run.children.some((child) => child.fds[0].kind === 'file' || child.fds[1].kind === 'file') ? 1 : 0;
}

export function sceneRows(run, size) {
  const shape = SHAPES[size] ?? SHAPES.hero;
  const depth = fileDepth(run);
  const bottom = depth ? fileRows(shape)[depth - 1] + shape.fileH : shape.childTop + shape.childH;
  return bottom + shape.fileGap + 3;
}

export function planScene(run, cols, rows, size) {
  const base = SHAPES[size] ?? SHAPES.hero;
  const height = sceneRows(run, size);
  const shift = size === 'mini' ? Math.max(0, Math.floor((rows - height) / 2)) : 0;
  const shape = { ...base, shellTop: base.shellTop + shift, childTop: base.childTop + shift };
  const shellW = cols < 60 ? shape.shellW - 2 : shape.shellW;
  const shell = { x: Math.floor((cols - shellW) / 2), y: shape.shellTop, w: shellW, h: shape.shellH };
  const fileTop = fileRows(shape);
  const strip = { y: Math.min(rows - 2, height - 2 + shift), x: 1, w: cols - 2 };
  const scene = { run, cols, rows, size, shape, shell, fileTop, strip, children: [], heredocs: [], files: [], reads: [], pipes: [], statuses: [], inside: null, statusAt: 2 };
  let done = 4;
  if (run.forks) {
    const places = slots(run.children.length, cols, shape);
    done = placeChildren(run, scene, places, placeHeredocs(run, scene, places, 2));
  } else if (run.parent) {
    const start = placeHeredocs(run, scene, slots(1, cols, shape), 2);
    scene.inside = { start, end: start + 6 };
    scene.statusAt = scene.inside.end;
    done = scene.inside.end;
  }
  scene.end = done + HOLD_STEPS;
  return scene;
}

export function shellStatus(scene, step) {
  if (step < scene.statusAt) return undefined;
  return scene.run.status;
}

export function shellCwd(scene, step) {
  return scene.inside && step >= scene.inside.end ? scene.run.after.cwd : scene.run.before.cwd;
}
