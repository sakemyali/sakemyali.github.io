import { useCallback, useEffect, useMemo, useState } from 'react';
import { colours, fillCell, reducedMotion, seeded, usePixelCanvas } from '../lib/pixel.js';

const operations = ['sa', 'sb', 'ss', 'pa', 'pb', 'ra', 'rb', 'rr', 'rra', 'rrb', 'rrr'];
const descriptions = ['Swap A', 'Swap B', 'Swap both', 'Push B to A', 'Push A to B', 'Rotate A', 'Rotate B', 'Rotate both', 'Reverse rotate A', 'Reverse rotate B', 'Reverse rotate both'];
const notch = 'polygon(3px 0,calc(100% - 3px) 0,calc(100% - 3px) 3px,100% 3px,100% calc(100% - 3px),calc(100% - 3px) calc(100% - 3px),calc(100% - 3px) 100%,3px 100%,3px calc(100% - 3px),0 calc(100% - 3px),0 3px,3px 3px)';

function sorted(a, b = []) {
  return b.length === 0 && a.every((value, index) => index === 0 || a[index - 1] < value);
}

function operate(a, b, command) {
  const nextA = [...a];
  const nextB = [...b];
  const swap = (stack) => { if (stack.length > 1) [stack[0], stack[1]] = [stack[1], stack[0]]; };
  const rotate = (stack) => { if (stack.length > 1) stack.push(stack.shift()); };
  const reverse = (stack) => { if (stack.length > 1) stack.unshift(stack.pop()); };
  if (command === 'sa' || command === 'ss') swap(nextA);
  if (command === 'sb' || command === 'ss') swap(nextB);
  if (command === 'pa' && nextB.length) nextA.unshift(nextB.shift());
  if (command === 'pb' && nextA.length) nextB.unshift(nextA.shift());
  if (command === 'ra' || command === 'rr') rotate(nextA);
  if (command === 'rb' || command === 'rr') rotate(nextB);
  if (command === 'rra' || command === 'rrr') reverse(nextA);
  if (command === 'rrb' || command === 'rrr') reverse(nextB);
  return { a: nextA, b: nextB };
}

function programMoves(input) {
  let a = [...input];
  let b = [];
  const moves = [];
  const emit = (command) => {
    ({ a, b } = operate(a, b, command));
    moves.push(command);
  };
  const forward = (index, length) => index <= Math.floor(length / 2);
  const finish = (name, value) => {
    const stack = name === 'a' ? a : b;
    const command = forward(stack.indexOf(value), stack.length) ? `r${name}` : `rr${name}`;
    while ((name === 'a' ? a : b)[0] !== value) emit(command);
  };
  if (sorted(a)) return moves;
  if (a.length === 2) {
    emit('sa');
    return moves;
  }
  if (a.length === 5) {
    while (a.length > 3) {
      finish('a', Math.min(...a));
      emit('pb');
    }
  } else {
    while (a.length > 3) emit('pb');
  }
  const highest = Math.max(...a);
  if (a[0] === highest) emit('ra');
  else if (a[1] === highest) emit('rra');
  if (a[0] > a[1]) emit('sa');
  while (b.length) {
    let cheapest;
    b.forEach((value, index) => {
      const larger = a.filter((candidate) => candidate > value);
      const target = Math.min(...(larger.length ? larger : a));
      const targetIndex = a.indexOf(target);
      const upB = forward(index, b.length);
      const upA = forward(targetIndex, a.length);
      const cost = (upB ? index : b.length - index) + (upA ? targetIndex : a.length - targetIndex);
      if (!cheapest || cost < cheapest.cost) cheapest = { value, target, upA, upB, cost };
    });
    if (cheapest.upA === cheapest.upB) {
      while (a[0] !== cheapest.target && b[0] !== cheapest.value) emit(cheapest.upA ? 'rr' : 'rrr');
    }
    finish('b', cheapest.value);
    finish('a', cheapest.target);
    emit('pa');
  }
  finish('a', Math.min(...a));
  return moves;
}

function shuffled(seed) {
  const random = seeded(seed);
  const values = Array.from({ length: 8 }, (_, index) => index + 1);
  for (let i = values.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  if (sorted(values)) [values[0], values[1]] = [values[1], values[0]];
  return values;
}

function newGame(a) {
  return { a, b: [], count: 0, playing: false, index: 0, last: '', program: false, attempt: null };
}

export default function PushSwap({ size = 'hero' }) {
  const [seed, setSeed] = useState(4242);
  const initial = useMemo(() => shuffled(seed), [seed]);
  const plan = useMemo(() => programMoves(initial), [initial]);
  const [game, setGame] = useState(() => newGame(initial));
  const isSorted = sorted(game.a, game.b);
  const draw = useCallback((ctx, { width, height, cols, rows, cell, pointer }) => {
    ctx.clearRect(0, 0, width, height);
    const half = Math.floor(cols / 2);
    const available = Math.max(1, half - 2);
    const stride = rows >= 18 ? 2 : 1;
    [game.a, game.b].forEach((stack, side) => {
      const origin = side * half;
      stack.forEach((value, index) => {
        const length = Math.max(1, Math.round(value / 8 * available));
        const y = index * stride;
        const hovered = pointer.inside && pointer.col >= origin && pointer.col < origin + half && pointer.row >= y && pointer.row < y + stride;
        for (let x = 0; x < length; x += 1) fillCell(ctx, origin + x + 1, y, cell, hovered || isSorted ? colours.accent : index === 0 ? colours.ink : side ? colours.mid : colours.dark);
        if (size === 'hero') {
          ctx.font = '10px monospace';
          ctx.fillStyle = colours.dark;
          ctx.fillText(String(value), (origin + length + 1) * cell + 3, y * cell + 10);
        }
      });
      if (!stack.length) {
        for (let x = 1; x < half - 1; x += 1) fillCell(ctx, origin + x, 0, cell, colours.faint);
      }
    });
  }, [game.a, game.b, isSorted, size]);
  const { ref, pointer } = usePixelCanvas(draw);

  useEffect(() => {
    if (!reducedMotion() || !ref.current) return;
    const canvas = ref.current;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    draw(ctx, { width, height, cols: Math.ceil(width / 14), rows: Math.ceil(height / 14), cell: 14, pointer });
  }, [draw, pointer, ref]);

  useEffect(() => {
    if (!game.playing) return undefined;
    const timer = window.setInterval(() => {
      setGame((value) => {
        if (!value.playing) return value;
        const command = plan[value.index];
        if (!command) return { ...value, playing: false };
        return { ...value, ...operate(value.a, value.b, command), index: value.index + 1, count: value.count + 1, last: command, playing: value.index + 1 < plan.length };
      });
    }, 280);
    return () => window.clearInterval(timer);
  }, [game.playing, plan]);

  function solve() {
    const attempt = game.program ? game.attempt : game.count;
    if (reducedMotion()) {
      const result = plan.reduce((value, command) => operate(value.a, value.b, command), { a: initial, b: [] });
      setGame({ ...newGame(initial), ...result, count: plan.length, index: plan.length, last: plan.at(-1) || '', program: true, attempt });
    } else setGame({ ...newGame(initial), playing: true, program: true, attempt });
  }

  return (
    <figure className="m-0 w-full text-ink" aria-label="Push swap sorting puzzle">
      <div className="label mb-2 grid grid-cols-2 text-ink-soft"><span>A · top ↓</span><span>B · top ↓</span></div>
      <canvas ref={ref} className="block w-full" style={{ height: size === 'hero' ? 266 : 112 }} role="img" aria-label={`Stack A: ${game.a.join(', ') || 'empty'}. Stack B: ${game.b.join(', ') || 'empty'}.`}>Two stacks of pixel bars.</canvas>
      {size !== 'row' && <>
        {size === 'hero' && <div className="flex flex-wrap gap-2">
          {operations.map((command, index) => <button type="button" key={command} title={descriptions[index]} aria-label={`${command}: ${descriptions[index]}`} disabled={game.playing} onClick={() => setGame((value) => {
            const start = value.program ? newGame(initial) : value;
            return { ...start, ...operate(start.a, start.b, command), count: start.count + 1, last: command };
          })} className={`bg-pale font-mono hover:bg-ink hover:text-page focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-40 ${size === 'hero' ? 'px-3 py-2 text-xs' : 'px-1.5 py-1 text-[10px]'}`} style={{ clipPath: notch }}>{command}</button>)}
        </div>}
        <div className={`flex flex-wrap items-center gap-2 ${size === 'hero' ? 'mt-5' : 'mt-2'}`}>
          <button type="button" onClick={game.playing ? () => setGame((value) => ({ ...value, playing: false })) : solve} className="bg-ink px-3 py-1.5 font-mono text-[11px] text-page" style={{ clipPath: notch }}>{game.playing ? 'Stop' : 'Solve'}</button>
          <button type="button" onClick={() => {
            const next = seed + 1;
            setSeed(next);
            setGame(newGame(shuffled(next)));
          }} className="bg-pale px-3 py-1.5 font-mono text-[11px]" style={{ clipPath: notch }}>Shuffle</button>
          <output className="font-mono text-[11px] tabular-nums" aria-live="polite">{game.count} moves{game.last ? ` · ${game.last}` : ''}{isSorted ? ' · Sorted' : ''}{size === 'card' ? ` / program ${plan.length}` : ''}</output>
        </div>
        {size === 'hero' && <figcaption className="mt-4 border-t border-line pt-3 font-mono text-xs text-ink-soft">
          <p>{game.program ? `Your attempt: ${game.attempt} moves · Program: ${plan.length} moves` : `Your moves: ${game.count} · Program: ${plan.length}`}{isSorted && !game.program ? ` · ${game.count === plan.length ? 'Matched the program' : `${Math.abs(game.count - plan.length)} ${game.count < plan.length ? 'fewer' : 'more'} moves`}` : ''}</p>
          <p className="mt-2">Sort A, smallest at the top. Leave B empty. Solve replays the same shuffle.</p>
        </figcaption>}
      </>}
    </figure>
  );
}
