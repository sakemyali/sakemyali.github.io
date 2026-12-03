import { useState } from 'react';
import { completeCommand, recallIndex, recalledCommand } from './japonette.js';

const START_CURSOR = { index: 0, scroll: 0 };

function caretOf(target) {
  return { index: target.selectionStart || 0, scroll: target.scrollLeft };
}

function replaceInput(prompt, command) {
  prompt.setInput(command);
  prompt.setCursor({ index: command.length, scroll: 0 });
}

function recall(event, prompt) {
  event.preventDefault();
  const next = recallIndex(prompt.historyIndex, prompt.history.length, event.key);
  prompt.setHistoryIndex(next);
  replaceInput(prompt, recalledCommand(prompt.history, next));
}

function complete(event, prompt) {
  const command = completeCommand(prompt.input);
  if (command === null) return;
  event.preventDefault();
  replaceInput(prompt, command);
}

export function CommandPrompt({ history, onRun }) {
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [cursor, setCursor] = useState(START_CURSOR);

  function submit(event) {
    event.preventDefault();
    if (!input.trim()) return;
    onRun(input);
    setInput('');
    setCursor(START_CURSOR);
    setHistoryIndex(-1);
  }

  function handleKeyDown(event) {
    const prompt = { input, history, historyIndex, setInput, setCursor, setHistoryIndex };
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') recall(event, prompt);
    if (event.key === 'Tab') complete(event, prompt);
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
