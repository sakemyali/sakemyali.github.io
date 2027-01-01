import { colours, fillCell } from '../../lib/pixel.js';
import { SEATS, tableAt } from './replay.js';

export const STATE_COLOURS = { eating: colours.ink, sleeping: colours.mid, thinking: colours.pale, died: colours.accent };

const FULL = { ring: 5, body: 2, fork: 1, margin: 2 };
const SMALL = { ring: 3, body: 1, fork: 0, margin: 1 };
const WIDEST = 2;
const FONT = '"Geist Mono", ui-monospace, monospace';

function ringCells(radius) {
  const cells = [];
  for (let y = -radius; y <= radius; y += 1) {
    for (let x = -radius; x <= radius; x += 1) if (Math.round(Math.hypot(x, y)) === radius) cells.push([x, y]);
  }
  const turn = ([x, y]) => (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI);
  return cells.sort((a, b) => turn(a) - turn(b));
}

const RINGS = new Map([FULL, SMALL].map((shape) => [shape, ringCells(shape.ring)]));

function planTable(cols, rows, shape) {
  const edges = 2 * (shape.ring + shape.margin) + 1;
  const lowest = Math.cos(Math.PI / SEATS);
  const widest = Math.sin((2 * Math.PI) / SEATS);
  const down = (rows - edges) / (1 + lowest);
  const across = Math.min((cols - edges) / (2 * widest), down * WIDEST);
  const centre = { x: (cols - 1) / 2, y: shape.margin + shape.ring + down };
  const at = (place) => {
    const angle = (2 * Math.PI * place) / SEATS;
    return { x: centre.x + across * Math.sin(angle), y: centre.y - down * Math.cos(angle) };
  };
  const seats = Array.from({ length: SEATS }, (_, seat) => {
    const { x, y } = at(seat);
    return { x: Math.round(x), y: Math.round(y) };
  });
  const forks = seats.map((seat, index) => {
    const next = seats[(index + 1) % SEATS];
    return { x: (seat.x + next.x) / 2, y: (seat.y + next.y) / 2 };
  });
  return { centre, seats, forks };
}

function paintSquare(context, cell, { x, y }, half, colour) {
  for (let row = -half; row <= half; row += 1) {
    for (let col = -half; col <= half; col += 1) fillCell(context, Math.round(x) + col, Math.round(y) + row, cell, colour);
  }
}

function paintSeat(context, cell, shape, spot, seat) {
  const ring = RINGS.get(shape);
  const lit = Math.floor(seat.hunger * ring.length);
  const full = seat.state === 'died' ? colours.accent : colours.dark;
  ring.forEach(([x, y], index) => fillCell(context, spot.x + x, spot.y + y, cell, index < lit ? full : colours.pale));
  const side = 2 * shape.body + 1;
  context.fillStyle = STATE_COLOURS[seat.state];
  context.fillRect((spot.x - shape.body) * cell + 1, (spot.y - shape.body) * cell + 1, side * cell - 1, side * cell - 1);
}

function besideHolder(fork, holder, shape) {
  const away = Math.hypot(fork.x - holder.x, fork.y - holder.y);
  const reach = (shape.ring + shape.fork + 2) / away;
  return { x: holder.x + (fork.x - holder.x) * reach, y: holder.y + (fork.y - holder.y) * reach };
}

function paintForks(context, cell, shape, plan, forks) {
  forks.forEach((holder, index) => {
    const rest = plan.forks[index];
    if (holder === null) paintSquare(context, cell, rest, shape.fork, colours.mid);
    else paintSquare(context, cell, besideHolder(rest, plan.seats[holder], shape), shape.fork, colours.ink);
  });
}

function write(context, text, x, y, cell, colour) {
  context.fillStyle = colour;
  context.fillText(text, (x + 0.5) * cell, (y + 0.5) * cell);
}

function paintWords(context, cell, plan, seats, clock) {
  context.font = `${Math.max(11, Math.round(cell * 1.6))}px ${FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  seats.forEach((seat, index) => write(context, String(index + 1), plan.seats[index].x, plan.seats[index].y, cell, seat.state === 'eating' ? '#FFFFFF' : colours.ink));
  const dead = seats.findIndex((seat) => seat.state === 'died');
  const line = Math.max(2, 18 / cell);
  write(context, `${clock} ms`, plan.centre.x, plan.centre.y, cell, colours.ink);
  if (dead >= 0) write(context, `${dead + 1} died`, plan.centre.x, plan.centre.y + line, cell, colours.ink);
}

export function drawTable(context, frame, { run, clock, cell, small }) {
  const shape = small ? SMALL : FULL;
  const rows = Math.floor(frame.height / cell);
  const cols = Math.floor((frame.width / cell - 1) / 2) * 2 + 1;
  const plan = planTable(cols, rows, shape);
  const { seats, forks } = tableAt(run, clock);
  context.clearRect(0, 0, frame.width, frame.height);
  context.save();
  context.translate((frame.width - cols * cell) / 2, (frame.height - rows * cell) / 2);
  paintForks(context, cell, shape, plan, forks);
  seats.forEach((seat, index) => paintSeat(context, cell, shape, plan.seats[index], seat));
  if (!small) paintWords(context, cell, plan, seats, clock);
  context.restore();
}
