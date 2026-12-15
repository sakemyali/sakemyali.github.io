import { colours, fillCell } from '../../lib/pixel.js';
import { arrivedShare, bytesInFlight, placeAt, shellCwd, shellStatus, statusCell, tetherOf } from './scene.js';
import { SHELL_PID } from './simulate.js';

const FADES = [null, colours.mid, colours.pale];

export function statusColour(status) {
  return status ? colours.accent : colours.ink;
}

function paintBlock(context, cell, box, outline, inside) {
  for (let row = 0; row < box.h; row += 1) {
    for (let col = 0; col < box.w; col += 1) {
      const edge = row === 0 || col === 0 || row === box.h - 1 || col === box.w - 1;
      fillCell(context, box.x + col, box.y + row, cell, edge ? outline : inside);
    }
  }
}

function paintCells(context, cell, cells, colour) {
  for (const [col, row] of cells) fillCell(context, col, row, cell, colour);
}

function storedBytes(file, run) {
  const child = run.children[file.command];
  return child ? Array.from(child.input ?? '').length : 0;
}

function paintFile(context, cell, file, step, run) {
  const { block } = file;
  const area = block.w * block.h;
  const poured = file.fills.reduce((sum, stream) => sum + arrivedShare(stream, step) * stream.total, 0);
  const lit = Math.min(area, Math.round(file.stored ? storedBytes(file, run) : poured));
  paintRing(context, cell, block, colours.mid);
  for (let index = 0; index < area; index += 1) {
    const col = block.x + (index % block.w);
    const row = block.y + block.h - 1 - Math.floor(index / block.w);
    fillCell(context, col, row, cell, index < lit ? (file.stored ? colours.mid : colours.dark) : colours.pale);
  }
}

function paintStream(context, cell, stream, step) {
  for (const { cell: [col, row] } of bytesInFlight(stream, step)) fillCell(context, col, row, cell, colours.ink);
}

function paintChannel(context, cell, cells, stream, step) {
  const trail = stream ? Math.min(cells.length, Math.ceil((arrivedShare(stream, step) * stream.total) / 2)) : 0;
  cells.forEach(([col, row], index) => fillCell(context, col, row, cell, index < trail ? colours.mid : colours.pale));
}

function settled(scene, step) {
  return scene.run.forks && step >= scene.statusAt;
}

function paintProcess(context, cell, item, step, status, lost) {
  const place = placeAt(item.move, step);
  if (!place) return;
  const done = step >= item.exit;
  const outline = !done ? colours.ink : lost ? colours.mid : statusColour(status);
  paintBlock(context, cell, { ...item.box, x: place.x, y: place.y }, outline, done ? colours.pale : colours.mid);
}

function paintShell(context, cell, scene, step) {
  const { shell, inside, run } = scene;
  const gone = run.status === null && step >= 3;
  const busy = inside && step >= inside.start && step < inside.end;
  paintBlock(context, cell, shell, gone ? colours.accent : colours.ink, gone ? colours.faint : busy ? colours.mid : colours.pale);
  const status = shellStatus(scene, step);
  if (status === undefined || status === null) return;
  for (let col = shell.x + 2; col < shell.x + shell.w - 2; col += 1) fillCell(context, col, shell.y + shell.h - 2, cell, statusColour(status));
}

function paintStatuses(context, cell, scene, step) {
  for (const status of scene.statuses) {
    const spot = statusCell(status, step);
    if (!spot || (status.reaches && step >= scene.statusAt)) continue;
    const colour = FADES[Math.floor(spot.fading * FADES.length)] ?? statusColour(status.status);
    const at = status.path.findIndex(([col, row]) => col === spot.cell[0] && row === spot.cell[1]);
    if (at > 0) fillCell(context, ...status.path[at - 1], cell, colours.mid);
    fillCell(context, spot.cell[0], spot.cell[1], cell, colour);
  }
}

function paintTethers(context, cell, scene, step) {
  scene.children.forEach((item, index) => {
    const last = index === scene.children.length - 1;
    if (step < item.move.arrive || (!last && settled(scene, step))) return;
    paintCells(context, cell, tetherOf(item.box, scene.shell), colours.pale);
  });
}

function terminalBytes(scene, step) {
  return scene.children.filter((item) => item.terminal).reduce((sum, item) => sum + arrivedShare(item.out, step) * item.out.total, 0);
}

function paintStrip(context, cell, scene, step) {
  const { strip } = scene;
  const lit = Math.min(strip.w, Math.round(terminalBytes(scene, step)));
  const drop = scene.children.filter((item) => item.terminal).at(-1)?.out.path.at(-1)?.[0] ?? strip.x;
  const start = Math.max(0, Math.min(strip.w - lit, drop - strip.x - Math.floor(lit / 2)));
  for (let col = 0; col < strip.w; col += 1) fillCell(context, strip.x + col, strip.y, cell, col >= start && col < start + lit ? colours.ink : colours.pale);
}

function paintGround(context, cell, scene) {
  for (let row = 0; row <= scene.rows; row += 1) for (let col = 0; col <= scene.cols; col += 1) fillCell(context, col, row, cell, colours.faint);
}

function paintChannels(context, cell, scene, step) {
  scene.pipes.forEach((pipe, index) => {
    if (step >= Math.max(scene.children[index].move.arrive, scene.children[index + 1].move.arrive)) paintChannel(context, cell, pipe.cells, pipe.stream, step);
  });
  for (const item of scene.children) {
    if (step < item.move.arrive || item.pipe || (item.terminal && !item.out.chars.length)) continue;
    paintChannel(context, cell, item.out.path, item.terminal ? item.out : null, step);
  }
  for (const stream of scene.reads) if (step >= stream.start) paintCells(context, cell, stream.path, colours.pale);
  for (const item of scene.heredocs) if (step >= item.move.arrive) paintCells(context, cell, item.stream.path, colours.pale);
}

function fileShown(scene, file, step) {
  const heredoc = scene.heredocs.find((item) => item.heredoc.command === file.command);
  if (!file.label && heredoc) return step >= heredoc.move.arrive;
  const owner = scene.children[file.command];
  return owner ? step >= owner.move.arrive : true;
}

export function paintScene(context, cell, scene, step) {
  paintGround(context, cell, scene);
  paintStrip(context, cell, scene, step);
  paintTethers(context, cell, scene, step);
  paintChannels(context, cell, scene, step);
  for (const file of scene.files) if (fileShown(scene, file, step)) paintFile(context, cell, file, step, scene.run);
  for (const item of scene.heredocs) paintProcess(context, cell, item, step, 0, step >= item.exit + 4);
  scene.children.forEach((item, index) => paintProcess(context, cell, item, step, item.child.status, index < scene.children.length - 1 && settled(scene, step)));
  paintShell(context, cell, scene, step);
  for (const item of scene.heredocs) paintStream(context, cell, item.stream, step);
  for (const stream of scene.reads) paintStream(context, cell, stream, step);
  for (const item of scene.children) paintStream(context, cell, item.out, step);
  paintStatuses(context, cell, scene, step);
}

function fitted(context, text, width) {
  if (context.measureText(text).width <= width) return text;
  let cut = text;
  while (cut.length > 1 && context.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut}…`;
}

function label(context, text, x, y, width, colour = colours.dark) {
  context.fillStyle = colour;
  context.fillText(fitted(context, text, width), x, y);
}

function shellLabels(context, cell, scene, step) {
  const { shell } = scene;
  const right = (shell.x + shell.w + 1) * cell;
  const room = scene.cols * cell - right;
  label(context, 'minishell', shell.x * cell, shell.y * cell - 4, shell.w * cell);
  label(context, `cwd ${shellCwd(scene, step)}`, right, (shell.y + 1) * cell, room);
  const status = shellStatus(scene, step);
  if (status === null) label(context, '$? none, the shell is gone', right, (shell.y + 2.6) * cell, room, colours.accent);
  else if (status !== undefined) label(context, `$? ${status}`, right, (shell.y + 2.6) * cell, room, statusColour(status));
}

function childLabels(context, cell, scene, step) {
  scene.children.forEach((item, index) => {
    if (step < item.move.arrive) return;
    const next = scene.children[index + 1];
    const right = (next ? next.box.x : scene.cols) * cell;
    label(context, item.child.argv[0] ?? '(empty)', item.box.x * cell, item.box.y * cell - 4, Math.floor(item.box.w / 2) * cell - 2);
    if (item.child.cwd) label(context, `cwd ${item.child.cwd}`, (item.box.x + item.box.w + 1) * cell, (item.box.y + 2) * cell, right - (item.box.x + item.box.w + 1) * cell);
    if (step < item.exit) return;
    const lost = index < scene.children.length - 1 && settled(scene, step);
    context.save();
    context.textAlign = 'center';
    context.font = `bold ${Math.round(cell * 1.8)}px "Geist Mono", ui-monospace, monospace`;
    label(context, String(item.child.status), (item.box.x + item.box.w / 2) * cell, (item.box.y + item.box.h / 2 + 0.6) * cell, (item.box.w - 2) * cell, lost ? colours.mid : statusColour(item.child.status));
    context.restore();
  });
  for (const item of scene.heredocs) if (step >= item.move.arrive) label(context, `<< ${item.heredoc.limiter}`, item.box.x * cell, (item.box.y + item.box.h + 1.2) * cell, 8 * cell);
}

function fileLabels(context, cell, scene, step) {
  for (const file of scene.files) {
    if (!file.label || !fileShown(scene, file, step)) continue;
    const owner = scene.children[file.command];
    const room = owner && file.stored ? (owner.box.w - 3) * cell : 8 * cell;
    label(context, file.name, (file.block.x - 1) * cell, (file.block.y + file.block.h + 2) * cell, Math.max(room, 3 * cell));
  }
}

export function paintLabels(context, cell, scene, step) {
  context.font = `${Math.round(cell * 1.2)}px "Geist Mono", ui-monospace, monospace`;
  context.textBaseline = 'alphabetic';
  shellLabels(context, cell, scene, step);
  childLabels(context, cell, scene, step);
  fileLabels(context, cell, scene, step);
}

export function paintRing(context, cell, rect, colour = colours.mid) {
  for (let col = rect.x - 1; col <= rect.x + rect.w; col += 1) {
    fillCell(context, col, rect.y - 1, cell, colour);
    fillCell(context, col, rect.y + rect.h, cell, colour);
  }
  for (let row = rect.y; row < rect.y + rect.h; row += 1) {
    fillCell(context, rect.x - 1, row, cell, colour);
    fillCell(context, rect.x + rect.w, row, cell, colour);
  }
}

export function terminalAt(scene, step) {
  return scene.run.terminal.map((entry) => {
    if (entry.pid === SHELL_PID) return step >= (scene.inside?.end ?? 2) ? entry.text : '';
    const item = scene.children.find((candidate) => candidate.child.pid === entry.pid);
    if (!item) return '';
    if (entry.stream === 'err') return step >= item.exit ? entry.text : '';
    if (!item.terminal) return '';
    return entry.text.slice(0, Math.round(arrivedShare(item.out, step) * entry.text.length));
  }).join('');
}
