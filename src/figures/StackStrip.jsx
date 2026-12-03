import { useCallback, useEffect, useState } from 'react';
import { colours, fillCell, reducedMotion, seeded, usePixelCanvas } from '../lib/pixel.js';

const random = seeded(4219);
const heights = Array.from({ length: 512 }, () => random());

export default function StackStrip({ size = 'hero' }) {
  const [focus, setFocus] = useState(false);
  const [position, setPosition] = useState(0.5);
  const draw = useCallback((ctx, { width, height, cols, rows, cell, pointer }) => {
    ctx.clearRect(0, 0, width, height);
    const active = pointer.inside || focus;
    const centre = pointer.inside ? pointer.col : Math.floor(position * (cols - 1));
    const reach = Math.max(3, Math.min(9, cols / 5));
    for (let col = 0; col < cols; col += 1) {
      const offset = (col - centre) / reach;
      const settle = active ? Math.exp(-offset * offset) : 0;
      const ordered = (col + 0.5) / cols;
      const bar = Math.max(1, Math.floor((heights[col % heights.length] * (1 - settle) + ordered * settle) * (rows - 1)) + 1);
      for (let level = 0; level < bar; level += 1) {
        const shade = level / Math.max(1, bar - 1);
        const colour = level === bar - 1 && settle > 0.55
          ? colours.accent
          : shade > 0.65 ? colours.ink : shade > 0.3 ? colours.dark : colours.mid;
        fillCell(ctx, col, rows - 1 - level, cell, colour);
      }
    }
  }, [focus, position]);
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

  return (
    <figure className="m-0 w-full" aria-label="Pixel sorting strip">
      <canvas
        ref={ref}
        className="block w-full outline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
        style={{ height: size === 'row' ? 126 : size === 'card' ? 200 : 420 }}
        role="slider"
        aria-label="Sorting focus; use left and right arrows to move across the bars"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position * 100)}
        tabIndex={0}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          setPosition((value) => event.key === 'Home' ? 0 : event.key === 'End' ? 1 : Math.max(0, Math.min(1, value + (event.key === 'ArrowRight' ? 0.04 : -0.04))));
        }}
      >Move across the bars to bring the nearby columns into order.</canvas>
      {size === 'hero' && <figcaption className="label mt-4 flex justify-between gap-4 text-ink-soft"><span>Disorder → order</span><span>Move across the bars</span></figcaption>}
    </figure>
  );
}
