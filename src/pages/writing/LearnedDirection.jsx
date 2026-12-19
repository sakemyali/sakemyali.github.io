import { useState } from "react";
import { seeded, gaussian } from "../../lib/pixel.js";
import ReservedLine from "./ReservedLine";

const CENTER = { x: 72, y: 70 };
const SCALE = 22;
const HIDDEN = (32 * Math.PI) / 180;
const SNAP = 5;
const METER = { x: 176, top: 10, height: 120, width: 12 };

const POINTS = (() => {
  const random = seeded(40);
  return Array.from({ length: 120 }, () => {
    const a = gaussian(random);
    const b = gaussian(random);
    const along = a * Math.cos(HIDDEN) + b * Math.sin(HIDDEN);
    return { a, b, payoff: Math.log1p(Math.exp(3 * (along - 0.3))) / 3 + 0.25 * gaussian(random) };
  });
})();
const SORTED = POINTS.map((point) => point.payoff).sort((x, y) => x - y);
const HIGH = SORTED[Math.floor(SORTED.length * 0.66)];
const MEAN = POINTS.reduce((sum, point) => sum + point.payoff, 0) / POINTS.length;
const TOTAL = POINTS.reduce((sum, point) => sum + (point.payoff - MEAN) ** 2, 0);

function solve(matrix, vector) {
  const size = vector.length;
  const rows = matrix.map((row, index) => [...row, vector[index]]);
  for (let column = 0; column < size; column++) {
    let pivot = column;
    for (let row = column + 1; row < size; row++) if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row;
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    for (let row = 0; row < size; row++) {
      if (row === column) continue;
      const factor = rows[row][column] / rows[column][column];
      for (let k = column; k <= size; k++) rows[row][k] -= factor * rows[column][k];
    }
  }
  return rows.map((row, index) => row[size] / row[index]);
}

function varianceLeft(angle) {
  const radians = (angle * Math.PI) / 180;
  const basis = POINTS.map((point) => {
    const u = point.a * Math.cos(radians) + point.b * Math.sin(radians);
    return [1, u, u * u, u * u * u];
  });
  const normal = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => basis.reduce((sum, row) => sum + row[i] * row[j], 0)));
  const right = [0, 1, 2, 3].map((i) => basis.reduce((sum, row, index) => sum + row[i] * POINTS[index].payoff, 0));
  const beta = solve(normal, right);
  const left = basis.reduce((sum, row, index) => sum + (POINTS[index].payoff - row.reduce((fit, value, k) => fit + value * beta[k], 0)) ** 2, 0);
  return left / TOTAL;
}

const LEFT = Array.from({ length: 180 }, (_, angle) => varianceLeft(angle));
const BEST = LEFT.indexOf(Math.min(...LEFT));
const WORST = Math.max(...LEFT);
const distance = (angle) => Math.min(Math.abs(angle - BEST), 180 - Math.abs(angle - BEST));
const snapped = (angle) => (distance(angle) <= SNAP ? BEST : angle);

const ON_IT = "On the direction the payoff follows, a fit along it leaves the least. The network finds a few of these among thousands.";
const OFF_IT = "Off that direction, a fit along the arrow leaves more.";
const PROMPT = "Hover or tap to aim the arrow.";

function Arrow({ angle, found }) {
  const radians = (angle * Math.PI) / 180;
  const dx = Math.cos(radians) * 64;
  const dy = Math.sin(radians) * 64;
  const colour = found ? "var(--accent)" : "var(--ink)";
  return (
    <g>
      {found && <line x1={CENTER.x - dx} y1={CENTER.y - dy} x2={CENTER.x + dx} y2={CENTER.y + dy} stroke="var(--accent)" strokeWidth="5" opacity="0.2" />}
      <line x1={CENTER.x - dx} y1={CENTER.y - dy} x2={CENTER.x + dx} y2={CENTER.y + dy} stroke={colour} strokeWidth="1" />
      <rect x={CENTER.x + dx - 2} y={CENTER.y + dy - 2} width="4" height="4" fill={colour} />
    </g>
  );
}

function Rug({ angle }) {
  const radians = (angle * Math.PI) / 180;
  const along = { x: Math.cos(radians), y: Math.sin(radians) };
  const across = { x: -along.y * 2, y: along.x * 2 };
  return POINTS.map((point, index) => {
    const u = (point.a * along.x + point.b * along.y) * SCALE;
    const x = CENTER.x + along.x * u;
    const y = CENTER.y + along.y * u;
    return (
      <line
        key={index}
        x1={x - across.x}
        y1={y - across.y}
        x2={x + across.x}
        y2={y + across.y}
        stroke={point.payoff > HIGH ? "var(--ink)" : "#B9B9B2"}
        strokeWidth="0.6"
      />
    );
  });
}

export default function LearnedDirection({ className = "" }) {
  const [angle, setAngle] = useState(120);
  const [touched, setTouched] = useState(false);
  const found = angle === BEST;
  const aim = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 200 - CENTER.x;
    const y = ((event.clientY - box.top) / box.height) * 140 - CENTER.y;
    setAngle(snapped(Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 180) % 180));
    setTouched(true);
  };
  const onKeyDown = (event) => {
    const step = { ArrowRight: 3, ArrowDown: 3, ArrowLeft: -3, ArrowUp: -3 }[event.key];
    if (!step) return;
    event.preventDefault();
    const from = found ? BEST + Math.sign(step) * SNAP : angle;
    setAngle(snapped((((from + step) % 180) + 180) % 180));
    setTouched(true);
  };
  const fill = (LEFT[angle] / WORST) * METER.height;

  return (
    <figure className={className}>
      <svg
        viewBox="0 0 200 140"
        className="block h-auto w-full [&:focus:not(:focus-visible)]:outline-none"
        role="img"
        aria-label="Illustration: a cloud of simulated draws whose payoff follows one hidden direction, an arrow to aim, and a bar for the variance a fit along the arrow leaves. Use the arrow keys to turn it."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerMove={(event) => event.pointerType === "mouse" && aim(event)}
        onPointerDown={aim}
      >
        {POINTS.map((point, index) => {
          const size = point.payoff > HIGH ? 2.6 : 1.6;
          return (
            <rect
              key={index}
              x={CENTER.x + point.a * SCALE - size / 2}
              y={CENTER.y + point.b * SCALE - size / 2}
              width={size}
              height={size}
              fill={point.payoff > HIGH ? "var(--ink)" : "#B9B9B2"}
            />
          );
        })}
        <Rug angle={angle} />
        <Arrow angle={angle} found={found} />
        <rect x={METER.x} y={METER.top} width={METER.width} height={METER.height} fill="none" stroke="#B9B9B2" strokeWidth="0.6" />
        <rect
          x={METER.x}
          y={METER.top + METER.height - fill}
          width={METER.width}
          height={fill}
          fill={found ? "var(--accent)" : "var(--ink)"}
          className="motion-safe:transition-[y,height] motion-safe:duration-200"
        />
      </svg>
      <figcaption className="mt-3 font-mono text-[12px] leading-relaxed text-ink-soft">
        Fig. 01 · An illustration: aim the arrow. The bar is what a fit along it leaves.
        <br />
        <ReservedLine text={!touched ? PROMPT : found ? ON_IT : OFF_IT} options={[PROMPT, ON_IT, OFF_IT]} />
      </figcaption>
    </figure>
  );
}
