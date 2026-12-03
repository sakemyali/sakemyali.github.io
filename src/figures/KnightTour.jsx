import { useCallback, useRef, useState } from "react";
import { usePixelCanvas, fillCell, colours, reducedMotion } from "../lib/pixel.js";

const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const SIZES = { L: 40, M: 28, S: 18 };
const HEIGHTS = { hero: 480, row: 126, card: 200 };
const DEFAULT_CELL = { hero: "M", row: "S", card: "S" };
const HOLD = 1400;

function reach(c, r, cols, rows) {
  return JUMPS.map(([dc, dr]) => [c + dc, r + dr]).filter(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows);
}

function nextSquare(t) {
  const [c, r] = t.tour[t.tour.length - 1];
  const free = reach(c, r, t.cols, t.rows).filter(([x, y]) => !t.seen[y * t.cols + x]);
  const cx = (t.cols - 1) / 2;
  const cy = (t.rows - 1) / 2;
  let best = null;
  let key = null;
  for (const [x, y] of free) {
    const degree = reach(x, y, t.cols, t.rows).filter(([a, b]) => !t.seen[b * t.cols + a]).length;
    const far = (x - cx) ** 2 + (y - cy) ** 2;
    if (!best || degree < key[0] || (degree === key[0] && far > key[1])) {
      best = [x, y];
      key = [degree, far];
    }
  }
  return best;
}

function step(t, now) {
  const n = nextSquare(t);
  t.at = now;
  if (n) {
    t.tour.push(n);
    t.seen[n[1] * t.cols + n[0]] = 1;
    if (t.tour.length === t.total) t.status = "done";
  } else {
    t.status = "dead";
  }
}

function randomSquare(cols, rows, not) {
  for (;;) {
    const sq = [Math.floor(Math.random() * cols), Math.floor(Math.random() * rows)];
    if (!not || sq[0] !== not[0] || sq[1] !== not[1] || cols * rows < 2) return sq;
  }
}

function begin(cols, rows, start) {
  const total = cols * rows;
  const t = {
    cols,
    rows,
    total,
    tour: [start],
    seen: new Uint8Array(total),
    status: "run",
    at: performance.now(),
    every: Math.min(160, Math.max(24, 32000 / total)),
  };
  t.seen[start[1] * cols + start[0]] = 1;
  if (reducedMotion()) {
    while (t.status === "run") step(t, t.at);
  }
  return t;
}

function solvedFrom(cols, rows, start) {
  let t = begin(cols, rows, start);
  for (let i = 0; i < 24 && reducedMotion() && t.status === "dead"; i++) {
    t = begin(cols, rows, randomSquare(cols, rows, start));
  }
  return t;
}

function hexMix(a, b, k) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(",")})`;
}

export default function KnightTour({ size = "hero" }) {
  const [cellKey, setCellKey] = useState(DEFAULT_CELL[size] || "M");
  const [info, setInfo] = useState({ move: 1, total: 0, status: "run" });
  const cellRef = useRef(SIZES[cellKey]);
  const tourRef = useRef(null);
  const layoutRef = useRef(null);
  const shownRef = useRef("");

  const draw = useCallback((ctx, state) => {
    const now = performance.now();
    const cell = cellRef.current;
    const cols = Math.max(3, Math.floor(state.width / cell));
    const rows = Math.max(3, Math.floor(state.height / cell));
    const ox = Math.floor((state.width - cols * cell) / 2);
    const oy = Math.floor((state.height - rows * cell) / 2);
    layoutRef.current = { ox, oy, cell, cols, rows };

    let t = tourRef.current;
    if (!t || t.cols !== cols || t.rows !== rows) {
      t = tourRef.current = solvedFrom(cols, rows, randomSquare(cols, rows));
    }
    if (t.status === "run" && now - t.at >= t.every) step(t, now);
    if (t.status !== "run" && !reducedMotion() && now - t.at > HOLD) {
      t = tourRef.current = begin(cols, rows, randomSquare(cols, rows, t.tour[0]));
    }

    const shown = `${t.tour.length}/${t.total}/${t.status}`;
    if (shown !== shownRef.current) {
      shownRef.current = shown;
      setInfo({ move: t.tour.length, total: t.total, status: t.status });
    }

    ctx.save();
    ctx.clearRect(0, 0, state.width, state.height);
    ctx.translate(ox, oy);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        fillCell(ctx, c, r, cell, (c + r) % 2 ? colours.faint : "#F7F7F4");
      }
    }
    const last = t.tour.length - 1;
    t.tour.forEach(([c, r], i) => {
      fillCell(ctx, c, r, cell, hexMix(colours.pale, colours.ink, last ? i / last : 1));
    });

    ctx.beginPath();
    t.tour.forEach(([c, r], i) => {
      const x = c * cell + cell / 2;
      const y = r * cell + cell / 2;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.strokeStyle = colours.accent;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;

    const [kc, kr] = t.tour[last];
    fillCell(ctx, kc, kr, cell, t.status === "dead" ? colours.ink : colours.accent);
    if (cell >= 18) {
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `${Math.round(cell * 0.7)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("♞", kc * cell + cell / 2, kr * cell + cell / 2 + 1);
    }

    const p = state.pointer;
    if (p && p.inside) {
      const hc = Math.floor((p.x - ox) / cell);
      const hr = Math.floor((p.y - oy) / cell);
      if (hc >= 0 && hr >= 0 && hc < cols && hr < rows) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = colours.ink;
        ctx.strokeRect(hc * cell + 0.5, hr * cell + 0.5, cell - 2, cell - 2);
        ctx.lineWidth = 2;
        ctx.strokeStyle = colours.accent;
        for (const [x, y] of reach(hc, hr, cols, rows)) {
          ctx.strokeRect(x * cell + 1, y * cell + 1, cell - 3, cell - 3);
        }
      }
    }
    ctx.restore();
  }, []);

  const { ref } = usePixelCanvas(draw, { cell: SIZES[cellKey] });

  const restartAt = (e) => {
    const L = layoutRef.current;
    if (!L) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left - L.ox) / L.cell);
    const r = Math.floor((e.clientY - rect.top - L.oy) / L.cell);
    if (c < 0 || r < 0 || c >= L.cols || r >= L.rows) return;
    tourRef.current = solvedFrom(L.cols, L.rows, [c, r]);
  };

  const pick = (key) => {
    cellRef.current = SIZES[key];
    tourRef.current = null;
    setCellKey(key);
  };

  const state =
    info.status === "dead"
      ? `DEAD END AT MOVE ${info.move} · STARTING AGAIN`
      : info.status === "done"
        ? "TOUR COMPLETE · EVERY SQUARE ONCE"
        : "WARNSDORFF: ALWAYS JUMP TO THE SQUARE WITH THE FEWEST ONWARD MOVES";

  return (
    <div className="w-full">
      <canvas
        ref={ref}
        onClick={restartAt}
        role="img"
        aria-label={`A knight's tour solved live with Warnsdorff's rule, move ${info.move} of ${info.total}`}
        className="block w-full cursor-pointer"
        style={{ height: HEIGHTS[size] || HEIGHTS.hero }}
      />
      {size === "hero" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="label text-ink-soft">
            FIG. 01 · KNIGHT&rsquo;S TOUR · {state} · HOVER A SQUARE FOR ITS MOVES, CLICK TO START THERE
          </p>
          <div className="flex items-center gap-4">
            <span className="label text-ink" aria-live="polite">
              <span className="mr-2 inline-block h-2 w-2 bg-accent" />
              MOVE {info.move} / {info.total}
            </span>
            <span className="label text-ink-faint">CELL</span>
            <div className="flex gap-1">
              {Object.keys(SIZES).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => pick(k)}
                  aria-pressed={k === cellKey}
                  className={`label h-6 w-6 border ${k === cellKey ? "border-ink bg-ink text-page" : "border-line bg-page text-ink-soft"}`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
