import { useEffect, useState } from 'react';
import { colours, reducedMotion } from '../lib/pixel.js';
import { INITIAL_SESSION, ROW_COMMANDS } from './terminal/samples.js';
import { answer } from './terminal/japonette.js';
import { RowPreview } from './terminal/RowPreview.jsx';
import { CommandLog } from './terminal/CommandLog.jsx';
import { CommandPrompt } from './terminal/CommandPrompt.jsx';

const CURSOR_STYLE = `@keyframes japonette-block{0%,49%{opacity:1}50%,100%{opacity:0}}.japonette-cursor{display:inline-block;width:8px;height:14px;vertical-align:-2px;background:var(--accent,#ff4a1c);animation:japonette-block 1.1s steps(1,end) infinite}@media(prefers-reduced-motion:reduce){.japonette-cursor{animation:none}}`;
const TYPE_MS = 85;
const HISTORY_LIMIT = 80;
const PADDING = { row: 'p-3 text-xs', card: 'p-4 text-xs', hero: 'p-5 text-xs sm:p-7 sm:text-sm' };
const HEIGHTS = { row: 126, card: 200, hero: 440 };

function useTypedCommand(row, hovered) {
  const [typed, setTyped] = useState(() => (reducedMotion() ? ROW_COMMANDS.idle : ''));
  useEffect(() => {
    if (!row) return undefined;
    const command = hovered ? ROW_COMMANDS.hovered : ROW_COMMANDS.idle;
    if (reducedMotion()) {
      setTyped(command);
      return undefined;
    }
    setTyped('');
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setTyped(command.slice(0, index));
      if (index >= command.length) window.clearInterval(timer);
    }, TYPE_MS);
    return () => window.clearInterval(timer);
  }, [row, hovered]);
  return typed;
}

function Header() {
  return <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/20 pb-3 text-xs uppercase tracking-wider"><span>japonette / 42 API</span><span className="text-white/50">Fictional sample data</span></div>;
}

export default function Terminal({ size = 'hero' }) {
  const [session, setSession] = useState(INITIAL_SESSION);
  const [history, setHistory] = useState([]);
  const [hovered, setHovered] = useState(false);
  const row = size === 'row';
  const typed = useTypedCommand(row, hovered);

  function run(command) {
    const result = answer(command, session);
    setSession(result.session);
    setHistory((entries) => [...entries, { command, output: result.output }].slice(-HISTORY_LIMIT));
  }

  return (
    <figure className="m-0 w-full">
      <style>{CURSOR_STYLE}</style>
      <div className={`flex w-full min-w-0 flex-col font-mono ${PADDING[size] ?? PADDING.hero}`} style={{ height: HEIGHTS[size] ?? HEIGHTS.hero, background: colours.ink, color: colours.faint }} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
        {!row && <Header />}
        {row ? <RowPreview typed={typed} hovered={hovered} /> : <>
          <CommandLog history={history} hero={size === 'hero'} />
          <CommandPrompt history={history} onRun={run} />
        </>}
      </div>
      {size === 'hero' && <figcaption className="label mt-4 flex flex-wrap justify-between gap-2 text-ink-soft"><span>Type a command</span><span>Fictional sample data · local simulation</span></figcaption>}
    </figure>
  );
}
