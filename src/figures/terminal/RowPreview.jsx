import { ROW_COMMANDS } from './samples.js';

const ROW_OUTPUTS = { idle: 'fictional-rook   c1r3p2\nfictional-fern   —', hovered: 'fictional-pixel\nlocation  c1r2p3' };

export function RowPreview({ typed, hovered }) {
  const mode = hovered ? 'hovered' : 'idle';
  return (
    <>
      <div className="whitespace-nowrap">$ {typed}<span className="japonette-cursor ml-1" aria-hidden="true" /></div>
      {typed === ROW_COMMANDS[mode] && <pre className="mt-2 whitespace-pre-wrap text-xs leading-snug text-white/65">{ROW_OUTPUTS[mode]}</pre>}
      <div className="mt-auto text-xs uppercase tracking-wider text-white/55">Fictional sample data</div>
    </>
  );
}
