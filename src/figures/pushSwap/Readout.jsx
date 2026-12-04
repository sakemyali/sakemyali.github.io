import { targetName } from './words.js';

function Reading({ term, big, children }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="label text-[11px] text-ink-soft">{term}</dt>
      <dd className={`m-0 font-mono tabular-nums text-ink ${big ? 'min-w-[5rem] text-2xl leading-7' : 'text-sm leading-7'}`}>{children}</dd>
    </div>
  );
}

function Count({ value }) {
  return (
    <>
      {value}
      <small className="text-xs text-ink-soft"> {value === 1 ? 'move' : 'moves'}</small>
    </>
  );
}

function Mark({ on }) {
  return <span aria-hidden="true" className={`absolute inset-x-0 -bottom-1 h-0.5 origin-left bg-accent transition-transform duration-500 ease-[var(--ease-out)] motion-reduce:transition-none ${on ? 'scale-x-100' : 'scale-x-0'}`} />;
}

export function Readout({ count, target, away, size, finished }) {
  return (
    <dl className="m-0 flex flex-wrap items-end gap-x-8 gap-y-2">
      <Reading term={finished ? 'You' : 'Moves'} big><output aria-live="off" className="relative inline-block"><Count value={count} /><Mark on={finished} /></output></Reading>
      <Reading term={targetName(target)} big>{target ? <Count value={target.moves.length} /> : '…'}</Reading>
      <Reading term="Out of place">{away} of {size}</Reading>
    </dl>
  );
}
