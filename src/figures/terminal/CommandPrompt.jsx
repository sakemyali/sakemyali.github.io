import { useState } from 'react';
import { completeCommand, recallIndex, recalledCommand } from './japonette.js';

const START_CURSOR = { index: 0, scroll: 0 };

function caretOf(target) {
  return { index: target.selectionStart || 0, scroll: target.scrollLeft };
}

export function CommandPrompt({ history, onRun }) {
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [cursor, setCursor] = useState(START_CURSOR);

  function replaceInput(command) {
    setInput(command);
    setCursor({ index: command.length, scroll: 0 });
  }

  function submit(event) {
    event.preventDefault();
    if (!input.trim()) return;
    onRun(input);
    setInput('');
    setCursor(START_CURSOR);
    setHistoryIndex(-1);
  }

  function recall(event) {
    event.preventDefault();
    const next = recallIndex(historyIndex, history.length, event.key);
    setHistoryIndex(next);
    replaceInput(recalledCommand(history, next));
  }

  function complete(event) {
    const command = completeCommand(input);
    if (command === null) return;
    event.preventDefault();
    replaceInput(command);
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') recall(event);
    if (event.key === 'Tab') complete(event);
  }

  function handleChange(event) {
    setInput(event.target.value);
    setCursor(caretOf(event.target));
  }

  return (
    <form onSubmit={submit} className="mt-3 flex items-center gap-2 border-t border-white/20 pt-3">
      <span aria-hidden="true">$</span>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <input aria-label="Japonette command" placeholder="japonette help" value={input} onChange={handleChange} onSelect={(event) => setCursor(caretOf(event.target))} onScroll={(event) => setCursor((value) => ({ ...value, scroll: event.target.scrollLeft }))} maxLength={256} className="block w-full min-w-0 bg-transparent text-inherit outline-offset-4 placeholder:text-white/55" style={{ caretColor: 'transparent' }} autoCapitalize="off" autoComplete="off" spellCheck={false} onKeyDown={handleKeyDown} />
        <span className="japonette-cursor pointer-events-none absolute top-1/2 -translate-y-1/2" style={{ left: `calc(${cursor.index}ch - ${cursor.scroll}px)` }} aria-hidden="true" />
      </div>
      <button type="submit" className="px-1 text-white/60 hover:text-white" aria-label="Run command">↵</button>
    </form>
  );
}
