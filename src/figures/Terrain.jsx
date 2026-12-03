import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { colours, fillCell, reducedMotion, seeded, usePixelCanvas } from '../lib/pixel.js';

const random = seeded(2604);
const noise = Array.from({ length: 4096 }, () => random());
const initialField = [[0.36, 0.28], [0.53, 0.23], [0.66, 0.4], [0.63, 0.69], [0.43, 0.76], [0.32, 0.56]];
const notch = 'polygon(4px 0,calc(100% - 4px) 0,calc(100% - 4px) 4px,100% 4px,100% calc(100% - 4px),calc(100% - 4px) calc(100% - 4px),calc(100% - 4px) 100%,4px 100%,4px calc(100% - 4px),0 calc(100% - 4px),0 4px,4px 4px)';

function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const sample = (a, b) => noise[((a * 127 + b * 311) % noise.length + noise.length) % noise.length];
  const low = sample(ix, iy) * (1 - sx) + sample(ix + 1, iy) * sx;
  const high = sample(ix, iy + 1) * (1 - sx) + sample(ix + 1, iy + 1) * sx;
  return low * (1 - sy) + high * sy;
}

function elevation(col, row) {
  return smoothNoise(col * 0.17, row * 0.17) + 0.5 * smoothNoise(col * 0.43, row * 0.43);
}

function inField(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [ax, ay] = points[i];
    const [bx, by] = points[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function fieldCells(points, cols, rows) {
  const cells = new Set();
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (inField((col + 0.5) / cols, (row + 0.5) / rows, points)) cells.add(`${col},${row}`);
    }
  }
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]) * cols, Math.abs(b[1] - a[1]) * rows)));
    for (let step = 0; step <= steps; step += 1) {
      const col = Math.min(cols - 1, Math.max(0, Math.floor((a[0] + (b[0] - a[0]) * step / steps) * cols)));
      const row = Math.min(rows - 1, Math.max(0, Math.floor((a[1] + (b[1] - a[1]) * step / steps) * rows)));
      cells.add(`${col},${row}`);
    }
  }
  return cells;
}

export default function Terrain({ size = 'hero' }) {
  const [field, setField] = useState(initialField);
  const [dimensions, setDimensions] = useState({ cols: 24, rows: 20 });
  const [factors, setFactors] = useState({ R: 180, K: 0.28, C: 0.35, P: 0.6 });
  const dragging = useRef(false);
  const cells = useMemo(() => fieldCells(field, dimensions.cols, dimensions.rows), [field, dimensions]);
  const ls = useMemo(() => {
    if (!cells.size) return 0;
    let slope = 0;
    cells.forEach((key) => {
      const [x, y] = key.split(',').map(Number);
      const dx = (elevation(x + 1, y) - elevation(x - 1, y)) / 2;
      const dy = (elevation(x, y + 1) - elevation(x, y - 1)) / 2;
      const sine = Math.sin(Math.atan(Math.hypot(dx, dy) * 1.8));
      slope += 65.41 * sine * sine + 4.56 * sine + 0.065;
    });
    return Math.pow(Math.sqrt(cells.size) * 14 / 22.13, 0.4) * slope / cells.size;
  }, [cells]);
  const estimate = factors.R * factors.K * ls * factors.C * factors.P;
  const draw = useCallback((ctx, { width, height, cols, rows, cell, pointer }) => {
    ctx.clearRect(0, 0, width, height);
    const selected = cols === dimensions.cols && rows === dimensions.rows ? cells : fieldCells(field, cols, rows);
    const bands = [colours.faint, colours.pale, colours.mid, colours.dark];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const key = `${col},${row}`;
        const marked = selected.has(key);
        const edge = marked && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !selected.has(`${col + dx},${row + dy}`));
        fillCell(ctx, col, row, cell, edge ? colours.accent : bands[Math.min(3, Math.floor(elevation(col, row) / 1.5 * 4))]);
        if (marked && !edge) {
          ctx.globalAlpha = 0.23;
          fillCell(ctx, col, row, cell, colours.accent);
          ctx.globalAlpha = 1;
        }
        if (pointer.inside && pointer.col === col && pointer.row === row) fillCell(ctx, col, row, cell, colours.accent);
      }
    }
  }, [cells, dimensions, field]);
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
    const canvas = ref.current;
    if (!canvas) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const cols = Math.max(1, Math.ceil(entry.contentRect.width / 14));
      const rows = Math.max(1, Math.ceil(entry.contentRect.height / 14));
      setDimensions((value) => value.cols === cols && value.rows === rows ? value : { cols, rows });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [ref]);

  function point(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const col = Math.max(0, Math.min(dimensions.cols - 1, Math.floor((event.clientX - bounds.left) / 14)));
    const row = Math.max(0, Math.min(dimensions.rows - 1, Math.floor((event.clientY - bounds.top) / 14)));
    return [(col + 0.5) / dimensions.cols, (row + 0.5) / dimensions.rows];
  }

  return (
    <figure className="m-0 w-full text-ink">
      <style>{`.terrain-factor{appearance:none;width:100%;height:14px;background:repeating-linear-gradient(to right,var(--ink,#0b0b0c) 0 12px,transparent 12px 14px);cursor:pointer}.terrain-factor::-webkit-slider-thumb{appearance:none;width:14px;height:22px;background:var(--page,#fff);border:2px solid var(--ink,#0b0b0c);border-radius:0}.terrain-factor::-moz-range-thumb{width:12px;height:20px;background:var(--page,#fff);border:2px solid var(--ink,#0b0b0c);border-radius:0}`}</style>
      <div style={{ display: 'grid', gridTemplateColumns: size === 'hero' ? 'repeat(auto-fit,minmax(min(100%,280px),1fr))' : '1fr', gap: size === 'hero' ? 28 : 0 }}>
        <canvas
          ref={ref}
          className="block w-full cursor-crosshair focus-visible:outline-2 focus-visible:outline-ink"
          style={{ height: size === 'row' ? 126 : size === 'card' ? 154 : 'clamp(196px, 32vw, 420px)', touchAction: 'none' }}
          tabIndex={0}
          role="img"
          aria-label="Draw a field by dragging over the terrain. Arrow keys move the field. Escape resets it."
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            dragging.current = true;
            setField([point(event)]);
          }}
          onPointerMove={(event) => {
            if (!dragging.current) return;
            const next = point(event);
            setField((points) => points.at(-1)?.[0] === next[0] && points.at(-1)?.[1] === next[1] ? points : [...points, next]);
          }}
          onPointerUp={(event) => {
            dragging.current = false;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          }}
          onPointerCancel={() => { dragging.current = false; }}
          onLostPointerCapture={() => { dragging.current = false; }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setField(initialField);
            const offset = { ArrowLeft: [-1 / dimensions.cols, 0], ArrowRight: [1 / dimensions.cols, 0], ArrowUp: [0, -1 / dimensions.rows], ArrowDown: [0, 1 / dimensions.rows] }[event.key];
            if (!offset) return;
            event.preventDefault();
            setField((points) => points.map(([x, y]) => [Math.max(0, Math.min(0.999, x + offset[0])), Math.max(0, Math.min(0.999, y + offset[1]))]));
          }}
        >Grey elevation bands with an orange outlined field.</canvas>
        {size === 'hero' && <div className="flex min-w-0 flex-col justify-between gap-5">
          <div><p className="label text-ink-soft">Illustrative erosion estimate</p><p className="mt-2 font-mono text-sm">A = R · K · LS · C · P</p><output className="mt-3 block font-mono text-5xl tabular-nums" aria-live="polite">{estimate.toFixed(2)}</output><p className="label mt-2 text-ink-soft">LS {ls.toFixed(3)} · {cells.size} field cells</p></div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-5">
            {[
              ['R', 'Rainfall', 0, 400, 10], ['K', 'Soil', 0, 0.6, 0.01], ['C', 'Cover', 0, 1, 0.01], ['P', 'Practice', 0, 1, 0.01],
            ].map(([key, label, min, max, step]) => <label key={key} className="block min-w-0"><span className="label mb-3 flex justify-between gap-2"><span>{key} · {label}</span><span>{factors[key]}</span></span><input className="terrain-factor" aria-label={`${key}: ${label}, illustrative factor`} type="range" min={min} max={max} step={step} value={factors[key]} onChange={(event) => setFactors((value) => ({ ...value, [key]: Number(event.target.value) }))} /></label>)}
          </div>
          <button type="button" onClick={() => setField(initialField)} className="self-start bg-ink px-4 py-2 font-mono text-xs text-page" style={{ clipPath: notch }}>Reset field</button>
        </div>}
      </div>
      {size !== 'row' && <figcaption className="mt-3 flex flex-wrap justify-between gap-2 font-mono text-xs uppercase tracking-wider text-ink-soft"><span>{size === 'hero' ? 'Drag an outline · slope determines LS' : 'Draw a field'}</span><span>{size === 'hero' ? 'Illustrative factors and terrain' : `A = ${estimate.toFixed(2)} · illustrative`}</span></figcaption>}
    </figure>
  );
}
