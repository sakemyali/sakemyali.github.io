import { useCallback, useRef, useState } from 'react';
import { reducedMotion, usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { createScene, LIGHT_START, orbitLight } from './minirt/scene.js';
import { createRay } from './minirt/trace.js';
import { lightAt, makeCamera, project } from './minirt/camera.js';
import { drawScene } from './minirt/drawScene.js';

const SIZES = { hero: { cell: 10, height: 'clamp(220px, 34vw, 440px)' }, card: { cell: 6, height: 200 }, row: { cell: 5, height: 126 } };
const STEP_CELLS = 2;
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const aim = createRay();

function within(value, margin, size) {
  return Math.min(size - margin, Math.max(margin, value));
}

function lightOnScreen(camera, x, y, cell) {
  return lightAt(camera, within(x, cell / 2, camera.width), within(y, cell / 2, camera.height), aim);
}

function pointedLight(event, cell) {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  return lightOnScreen(makeCamera(width, height), event.clientX - left, event.clientY - top, cell);
}

function nudgedLight(event, cell, current, offset) {
  const { width, height } = event.currentTarget.getBoundingClientRect();
  const camera = makeCamera(width, height);
  const spot = project(camera, current);
  return lightOnScreen(camera, spot.x + offset[0] * cell * STEP_CELLS, spot.y + offset[1] * cell * STEP_CELLS, cell);
}

function Caption() {
  return <figcaption className="mt-3 flex flex-wrap justify-between gap-2 font-mono text-xs uppercase tracking-wider text-ink-soft"><span>Drag to move the light · arrow keys too</span><span>One ray per cell, plus a shadow ray · ambient and diffuse light with hard shadows</span></figcaption>;
}

export default function MiniRT({ size = 'hero' }) {
  const spec = SIZES[size] ?? SIZES.hero;
  const hero = size === 'hero';
  const [light, setLight] = useState(LIGHT_START);
  const dragging = useRef(false);
  const cache = useRef({ cell: spec.cell, key: '', tones: null });
  cache.current.cell = spec.cell;

  const draw = useCallback((context, frame) => {
    const lit = hero || reducedMotion() ? light : orbitLight(frame.time ?? 0);
    drawScene(context, frame, createScene(lit), cache.current);
  }, [hero, light]);
  const { ref, pointer } = usePixelCanvas(draw, { cell: spec.cell });
  useStillRepaint(ref, draw, pointer);

  const canvasStyle = { height: spec.height, touchAction: hero ? 'none' : undefined };
  if (!hero) return <canvas ref={ref} className="block w-full" style={canvasStyle} role="img" aria-label="A ray traced sphere and cylinder on a floor, lit by one moving point light that casts hard shadows" />;

  const press = (event) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = true;
    setLight(pointedLight(event, spec.cell));
  };
  const move = (event) => {
    if (dragging.current) setLight(pointedLight(event, spec.cell));
  };
  const release = () => {
    dragging.current = false;
  };
  const nudge = (event) => {
    const offset = KEYS[event.key];
    if (!offset) return;
    event.preventDefault();
    setLight(nudgedLight(event, spec.cell, light, offset));
  };

  return (
    <figure className="m-0 w-full text-ink">
      <canvas
        ref={ref}
        className="block w-full cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-ink"
        style={canvasStyle}
        tabIndex={0}
        role="img"
        aria-label="A ray traced sphere and cylinder on a floor, lit by one point light that casts hard shadows. Drag, or use the arrow keys, to move the light."
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={nudge}
      >A sphere and a cylinder on a floor, shaded in grey steps, with an orange cell for the light.</canvas>
      <Caption />
    </figure>
  );
}
