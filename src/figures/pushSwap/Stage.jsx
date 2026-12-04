import { OpButton } from './OpButton.jsx';
import { changes } from './stacks.js';
import { CELL, stageHeight, strideFor } from './geometry.js';

function Head({ name, className }) {
  return <span className={`label self-end pb-2 whitespace-nowrap text-ink ${className}`}>{name}<span className="text-ink-soft"> · top</span></span>;
}

export function Stage({ size, stacks, canvas, locked, onMove, onPreview }) {
  const swapHeight = 2 * strideFor(size) * CELL - CELL;
  const op = (command, main) => <OpButton command={command} main={main} disabled={locked || !changes(stacks.a, stacks.b, command)} onMove={onMove} onPreview={onPreview} />;
  return (
    <div role="group" aria-label="Moves" className="grid grid-cols-[auto_minmax(0,5fr)_minmax(0,3fr)_minmax(0,5fr)_auto] gap-x-1.5 sm:gap-x-3">
      <Head name="A" className="col-start-2 row-start-1" />
      <div className="col-start-3 row-start-1 flex flex-wrap content-end justify-center gap-1 pb-2">{op('pb', true)}{op('pa', true)}</div>
      <Head name="B" className="col-start-4 row-start-1" />
      <div className="col-start-1 row-start-2 flex items-center self-start" style={{ height: swapHeight }}>{op('sa')}</div>
      <div className="col-start-2 col-end-5 row-start-2" style={{ height: stageHeight(size) }}>{canvas}</div>
      <div className="col-start-5 row-start-2 flex items-center self-start" style={{ height: swapHeight }}>{op('sb')}</div>
      <div className="col-start-2 row-start-3 flex flex-wrap gap-1 pt-3">{op('ra', 'labelled')}{op('rra', 'labelled')}</div>
      <div className="col-start-3 row-start-3 flex flex-wrap content-start justify-center gap-1 pt-3">{op('ss')}{op('rr')}{op('rrr')}</div>
      <div className="col-start-4 row-start-3 flex flex-wrap content-start gap-1 pt-3">{op('rb')}{op('rrb')}</div>
    </div>
  );
}
