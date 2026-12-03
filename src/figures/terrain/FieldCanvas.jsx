import { useRef } from 'react';
import { INITIAL_FIELD, appendPoint, keyOffset, shiftField } from './field.js';

const CELL = 14;
const HEIGHTS = { row: 126, card: 154, hero: 'clamp(196px, 32vw, 420px)' };

function fieldPoint(event, dimensions) {
  const bounds = event.currentTarget.getBoundingClientRect();
  const col = Math.max(0, Math.min(dimensions.cols - 1, Math.floor((event.clientX - bounds.left) / CELL)));
  const row = Math.max(0, Math.min(dimensions.rows - 1, Math.floor((event.clientY - bounds.top) / CELL)));
  return [(col + 0.5) / dimensions.cols, (row + 0.5) / dimensions.rows];
}

export function FieldCanvas({ canvasRef, size, dimensions, onFieldChange }) {
  const dragging = useRef(false);

  const stopDragging = () => {
    dragging.current = false;
  };

  const handlePointerDown = (event) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = true;
    onFieldChange([fieldPoint(event, dimensions)]);
  };

  const handlePointerMove = (event) => {
    if (!dragging.current) return;
    const next = fieldPoint(event, dimensions);
    onFieldChange((points) => appendPoint(points, next));
  };

  const handlePointerUp = (event) => {
    stopDragging();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') onFieldChange(INITIAL_FIELD);
    const offset = keyOffset(event.key, dimensions);
    if (!offset) return;
    event.preventDefault();
    onFieldChange((points) => shiftField(points, offset));
  };

  return (
    <canvas
      ref={canvasRef}
      className="block w-full cursor-crosshair focus-visible:outline-2 focus-visible:outline-ink"
      style={{ height: HEIGHTS[size] ?? HEIGHTS.hero, touchAction: 'none' }}
      tabIndex={0}
      role="img"
      aria-label="Draw a field by dragging over the terrain. Arrow keys move the field. Escape resets it."
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={stopDragging}
      onLostPointerCapture={stopDragging}
      onKeyDown={handleKeyDown}
    >Grey elevation bands with an orange outlined field.</canvas>
  );
}
