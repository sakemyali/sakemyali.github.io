import { useCallback, useEffect, useRef, useState } from 'react';
import { reducedMotion, usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { autoNotch, autoState } from './fractol/auto.js';
import { createRaster, paintFractal } from './fractol/paint.js';
import { PAN_KEYS, launchState, panState, zoomState } from './fractol/view.js';
import { SetPanel } from './fractol/SetPanel.jsx';

const CELLS = { hero: 8, card: 6, row: 5 };
const HEIGHTS = { row: 126, card: 200 };
const LINE_PIXELS = 33;
const NOTCH_PIXELS = 50;
const SET_NAMES = { mandelbrot: 'Mandelbrot set', julia: 'Julia set', burningShip: 'Burning Ship' };

function pointerFraction(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const side = Math.min(rect.width, rect.height) || 1;
  return [(clientX - rect.left) / side, (clientY - rect.top) / side];
}

function useWheelZoom(ref, zoom) {
  const travel = useRef(0);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const onWheel = (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      travel.current += event.deltaMode === 1 ? event.deltaY * LINE_PIXELS : event.deltaY;
      if (Math.abs(travel.current) < NOTCH_PIXELS) return;
      const direction = travel.current < 0 ? 1 : -1;
      travel.current = 0;
      zoom(...pointerFraction(canvas, event.clientX, event.clientY), direction);
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [ref, zoom]);
}

function Caption({ limit }) {
  return (
    <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-3">
      <span className="label text-ink-soft">Click, or ⌘/Ctrl + scroll, to zoom · arrow keys pan · 1.42x a notch · <output aria-label="Iteration limit">{limit}</output> iterations</span>
      <span className="font-mono text-xs leading-relaxed text-ink-soft">Each notch in adds 10 iterations and each notch out takes 10 off, never below 42. From the launch view, zoom stops 81 notches in and 8 notches out. Ink cells reached the limit, orange cells escaped beside an ink cell, and greys darken as the escape count rises.</span>
    </figcaption>
  );
}

function AutoZoom({ size }) {
  const cell = CELLS[size] ?? CELLS.card;
  const raster = useRef(createRaster());
  const draw = useCallback((context, frame) => {
    const notch = reducedMotion() ? 0 : autoNotch(frame.time ?? 0);
    const scene = autoState(frame.width, frame.height, notch);
    paintFractal(context, frame, raster.current, { ...scene, set: 'mandelbrot', cell });
  }, [cell]);
  const { ref, pointer } = usePixelCanvas(draw, { cell });
  useStillRepaint(ref, draw, pointer);
  return <canvas ref={ref} role="img" aria-label="Pixel Mandelbrot set zooming 1.42x a notch toward the edge of the period-3 bulb" className="block w-full" style={{ height: HEIGHTS[size] ?? HEIGHTS.card }} />;
}

function Explorer() {
  const [set, setSet] = useState('mandelbrot');
  const [state, setState] = useState(launchState);
  const raster = useRef(createRaster());
  const draw = useCallback((context, frame) => {
    paintFractal(context, frame, raster.current, { ...state, set, cell: CELLS.hero });
  }, [state, set]);
  const { ref, pointer } = usePixelCanvas(draw, { cell: CELLS.hero });
  useStillRepaint(ref, draw, pointer);
  const zoom = useCallback((fx, fy, direction) => setState((current) => zoomState(current, fx, fy, direction)), []);
  useWheelZoom(ref, zoom);

  const pan = (event) => {
    const step = PAN_KEYS[event.key];
    if (!step) return;
    event.preventDefault();
    setState((current) => panState(current, ...step));
  };
  const click = (event) => zoom(...pointerFraction(event.currentTarget, event.clientX, event.clientY), 1);
  const choose = (next) => {
    setSet(next);
    setState(launchState());
  };

  return (
    <figure className="m-0 w-full text-ink">
      <div className="grid gap-7 md:grid-cols-[minmax(0,480px)_minmax(0,1fr)]">
        <canvas
          ref={ref}
          role="img"
          aria-label={`${SET_NAMES[set]} drawn by escape time at ${state.limit} iterations. Click, or hold Command or Control and scroll, to zoom at the pointer. Arrow keys pan.`}
          tabIndex={0}
          className="block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-ink"
          style={{ aspectRatio: '1', touchAction: 'manipulation' }}
          onClick={click}
          onKeyDown={pan}
        />
        <SetPanel set={set} state={state} onSet={choose} onZoom={(direction) => zoom(0.5, 0.5, direction)} onReset={() => setState(launchState())} />
      </div>
      <Caption limit={state.limit} />
    </figure>
  );
}

export default function Fractol({ size = 'hero' }) {
  return size === 'hero' ? <Explorer /> : <AutoZoom size={size} />;
}
