import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePixelCanvas } from '../lib/pixel.js';
import { useStillRepaint } from './useStillRepaint.js';
import { INITIAL_FIELD, fieldCells } from './terrain/field.js';
import { INITIAL_FACTORS, slopeLength, soilLoss } from './terrain/erosion.js';
import { drawTerrain } from './terrain/drawTerrain.js';
import { FieldCanvas } from './terrain/FieldCanvas.jsx';
import { FactorPanel } from './terrain/FactorPanel.jsx';

const CELL = 14;
const FACTOR_STYLE = `.terrain-factor{appearance:none;width:100%;height:14px;background:repeating-linear-gradient(to right,var(--ink,#0b0b0c) 0 12px,transparent 12px 14px);cursor:pointer}.terrain-factor::-webkit-slider-thumb{appearance:none;width:14px;height:22px;background:var(--page,#fff);border:2px solid var(--ink,#0b0b0c);border-radius:0}.terrain-factor::-moz-range-thumb{width:12px;height:20px;background:var(--page,#fff);border:2px solid var(--ink,#0b0b0c);border-radius:0}`;

function useGridResize(ref, setDimensions) {
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const cols = Math.max(1, Math.ceil(entry.contentRect.width / CELL));
      const rows = Math.max(1, Math.ceil(entry.contentRect.height / CELL));
      setDimensions((value) => (value.cols === cols && value.rows === rows ? value : { cols, rows }));
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [ref, setDimensions]);
}

function Caption({ hero, estimate }) {
  return <figcaption className="mt-3 flex flex-wrap justify-between gap-2 font-mono text-xs uppercase tracking-wider text-ink-soft"><span>{hero ? 'Drag an outline · slope determines LS' : 'Draw a field'}</span><span>{hero ? 'Illustrative factors and terrain' : `A = ${estimate.toFixed(2)} · illustrative`}</span></figcaption>;
}

export default function Terrain({ size = 'hero' }) {
  const hero = size === 'hero';
  const [field, setField] = useState(INITIAL_FIELD);
  const [factors, setFactors] = useState(INITIAL_FACTORS);
  const [dimensions, setDimensions] = useState({ cols: 24, rows: 20 });
  const cells = useMemo(() => fieldCells(field, dimensions.cols, dimensions.rows), [field, dimensions]);
  const slopeFactor = useMemo(() => slopeLength(cells), [cells]);
  const estimate = soilLoss(factors, slopeFactor);
  const draw = useCallback((context, frame) => drawTerrain(context, frame, { cells, dimensions, field }), [cells, dimensions, field]);
  const { ref, pointer } = usePixelCanvas(draw);
  useStillRepaint(ref, draw, pointer);
  useGridResize(ref, setDimensions);

  const changeFactor = (key, value) => setFactors((current) => ({ ...current, [key]: value }));

  return (
    <figure className="m-0 w-full text-ink">
      <style>{FACTOR_STYLE}</style>
      <div style={{ display: 'grid', gridTemplateColumns: hero ? 'repeat(auto-fit,minmax(min(100%,280px),1fr))' : '1fr', gap: hero ? 28 : 0 }}>
        <FieldCanvas canvasRef={ref} size={size} dimensions={dimensions} onFieldChange={setField} />
        {hero && <FactorPanel estimate={estimate} slopeFactor={slopeFactor} cellCount={cells.size} factors={factors} onFactorChange={changeFactor} onReset={() => setField(INITIAL_FIELD)} />}
      </div>
      {size !== 'row' && <Caption hero={hero} estimate={estimate} />}
    </figure>
  );
}
