import { useEffect } from 'react';
import { reducedMotion } from '../lib/pixel.js';
import { CELL } from './terrain/field.js';

function paintStill(canvas, draw, pointer) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const context = canvas.getContext('2d');
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  draw(context, {
    width,
    height,
    cols: Math.ceil(width / CELL),
    rows: Math.ceil(height / CELL),
    cell: CELL,
    pointer,
  });
}

export function useStillRepaint(ref, draw, pointer) {
  useEffect(() => {
    if (!reducedMotion() || !ref.current) return;
    paintStill(ref.current, draw, pointer);
  }, [draw, pointer, ref]);
}
