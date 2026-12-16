import { useMemo, useState } from 'react';
import { removeQuotes } from './expand.js';
import { lex } from './lex.js';
import { PRESETS } from './presets.js';
import { simulate } from './simulate.js';

export function heredocLines(line) {
  const preset = PRESETS.find((item) => item.line === line);
  if (preset) return preset.heredoc;
  const tokens = lex(line);
  const limiters = tokens.filter((token, index) => tokens[index - 1]?.type === 'heredoc').map((token) => removeQuotes(token.value));
  return limiters.map((limiter) => `hello\n$USER\n${limiter}`).join('\n');
}

export function useShellRun() {
  const [line, setLine] = useState(PRESETS[0].line);
  const [committed, setCommitted] = useState({ line: PRESETS[0].line, count: 0 });
  const run = useMemo(() => simulate(committed.line, heredocLines(committed.line)), [committed]);
  const commit = (next) => setCommitted((current) => ({ line: next, count: current.count + 1 }));
  const choose = (label) => {
    const preset = PRESETS.find((item) => item.label === label);
    setLine(preset.line);
    commit(preset.line);
  };
  const preset = PRESETS.find((item) => item.line === committed.line)?.label;
  return { line, setLine, run, count: committed.count, commit: () => commit(line), choose, preset };
}
