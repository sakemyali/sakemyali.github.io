import { useCallback, useState } from 'react';
import { usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { nextPosition } from './stackStrip/bars.js';
import { drawStrip } from './stackStrip/drawStrip.js';

const HEIGHTS = { row: 126, card: 200, hero: 420 };
const POSITION_KEYS = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];

export default function StackStrip({ size = 'hero' }) {
  const [focus, setFocus] = useState(false);
  const [position, setPosition] = useState(0.5);
  const draw = useCallback((context, frame) => drawStrip(context, frame, { focus, position }), [focus, position]);
  const { ref, pointer } = usePixelCanvas(draw);
  useStillRepaint(ref, draw, pointer);

  const handleKeyDown = (event) => {
    if (!POSITION_KEYS.includes(event.key)) return;
    event.preventDefault();
    setPosition((value) => nextPosition(value, event.key));
  };

  return (
    <figure className="m-0 w-full" aria-label="Pixel sorting strip">
      <canvas
        ref={ref}
        className="block w-full outline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
        style={{ height: HEIGHTS[size] ?? HEIGHTS.hero }}
        role="slider"
        aria-label="Sorting focus; use left and right arrows to move across the bars"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position * 100)}
        tabIndex={0}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onKeyDown={handleKeyDown}
      >Move across the bars to bring the nearby columns into order.</canvas>
      {size === 'hero' && <figcaption className="label mt-4 flex justify-between gap-4 text-ink-soft"><span>Disorder → order</span><span>Move across the bars</span></figcaption>}
    </figure>
  );
}
