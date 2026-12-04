import { useCallback, useState } from 'react';
import { usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { drawStrip } from './stackStrip/drawStrip.js';
import { PresetChoice } from './PresetChoice.jsx';

const HEIGHTS = { row: 126, card: 200, hero: 420 };
const POSITIONS = [{ label: 'Start', value: 0 }, { label: 'Quarter', value: 0.25 }, { label: 'Middle', value: 0.5 }, { label: 'Three quarters', value: 0.75 }, { label: 'End', value: 1 }];

export default function StackStrip({ size = 'hero' }) {
  const [focus, setFocus] = useState(false);
  const [position, setPosition] = useState(0.5);
  const draw = useCallback((context, frame) => drawStrip(context, frame, { focus, position }), [focus, position]);
  const { ref, pointer } = usePixelCanvas(draw);
  useStillRepaint(ref, draw, pointer);

  return (
    <figure className="m-0 w-full" aria-label="Pixel sorting strip">
      <canvas ref={ref} className="block w-full" style={{ height: HEIGHTS[size] ?? HEIGHTS.hero }} role="img" aria-label="Bars that fall into order near the chosen point">Move across the bars to bring the nearby columns into order.</canvas>
      <div className="mt-3" onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}>
        <PresetChoice name="Sorting focus" presets={POSITIONS} value={position} onChoose={setPosition} />
      </div>
      {size === 'hero' && <figcaption className="label mt-4 flex justify-between gap-4 text-ink-soft"><span>Disorder → order</span><span>Move across the bars</span></figcaption>}
    </figure>
  );
}
