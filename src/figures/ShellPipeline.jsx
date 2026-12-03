import { useEffect, useMemo, useState } from 'react';
import { colours, reducedMotion } from '../lib/pixel.js';

function tokenize(line) {
  const tokens = [];
  let word = '';
  let raw = '';
  let quote = '';
  let started = false;
  const flush = () => {
    if (started) tokens.push({ type: 'word', value: word, raw });
    word = '';
    raw = '';
    started = false;
  };
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quote) {
      raw += char;
      if (char === quote) quote = '';
      else if (char === '\\' && quote === '"' && ['"', '\\', '$', '`'].includes(line[i + 1])) {
        i += 1;
        word += line[i];
        raw += line[i];
      } else word += char;
    } else if (char === "'" || char === '"') {
      quote = char;
      started = true;
      raw += char;
    } else if (char === '\\') {
      if (i + 1 === line.length) return { tokens, error: 'minishell: syntax error: incomplete escape' };
      started = true;
      raw += char + line[i + 1];
      word += line[++i];
    } else if (/\s/.test(char)) flush();
    else if (char === '|') {
      flush();
      tokens.push({ type: 'pipe', value: '|', raw: '|' });
    } else if (';&<>'.includes(char)) return { tokens, error: `minishell: unsupported operator: ${char}` };
    else {
      started = true;
      word += char;
      raw += char;
    }
  }
  if (quote) return { tokens, error: 'minishell: syntax error: unclosed quote' };
  flush();
  return { tokens, error: '' };
}

function expandSet(value) {
  const decoded = value.replaceAll('\\n', '\n').replaceAll('\\t', '\t');
  if (decoded === '[:lower:]') return 'abcdefghijklmnopqrstuvwxyz';
  if (decoded === '[:upper:]') return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return decoded.replace(/(.)-(.)/g, (_, start, end) => {
    const low = start.charCodeAt(0);
    const high = end.charCodeAt(0);
    return high < low || high - low > 128 ? `${start}-${end}` : Array.from({ length: high - low + 1 }, (__, index) => String.fromCharCode(low + index)).join('');
  });
}

function runCommand(words, input) {
  const [name, ...args] = words;
  if (name === 'echo') {
    let index = 0;
    while (/^-n+$/.test(args[index] || '')) index += 1;
    return { output: args.slice(index).join(' ') + (index ? '' : '\n') };
  }
  if (name === 'cat') {
    if (!args.length) return { output: input };
    const files = { 'sample.txt': 'hello pixels\nhello shell\n', 'letters.txt': 'abc\ndef\n' };
    let output = '';
    for (const arg of args) {
      if (arg === '-') output += input;
      else if (Object.hasOwn(files, arg)) output += files[arg];
      else return { output, error: `cat: ${arg}: No such file or directory` };
    }
    return { output };
  }
  if (name === 'wc') {
    const counts = { l: (input.match(/\n/g) || []).length, w: input.trim() ? input.trim().split(/\s+/).length : 0, c: new TextEncoder().encode(input).length, m: Array.from(input).length };
    const flags = args.join('').replaceAll('-', '');
    if (args.some((arg) => !/^-[lwcm]+$/.test(arg))) return { output: '', error: 'wc: supported options: -l -w -c -m' };
    return { output: (flags ? [...new Set(flags)].map((flag) => counts[flag]).join(' ') : `${counts.l} ${counts.w} ${counts.c}`) + '\n' };
  }
  if (name === 'rev') {
    if (args.length) return { output: '', error: 'rev: this sample reads from the pipe' };
    return { output: input.split('\n').map((line) => Array.from(line).reverse().join('')).join('\n') };
  }
  if (name === 'tr') {
    const deleting = args[0] === '-d';
    const sets = deleting ? args.slice(1) : args;
    if (sets.length !== (deleting ? 1 : 2) || (!deleting && !sets[1])) return { output: '', error: 'tr: usage: tr SET1 SET2 or tr -d SET1' };
    const from = Array.from(expandSet(sets[0]));
    const to = deleting ? [] : Array.from(expandSet(sets[1]));
    return { output: Array.from(input).map((char) => {
      const index = from.indexOf(char);
      return index < 0 ? char : deleting ? '' : to[Math.min(index, to.length - 1)];
    }).join('') };
  }
  return { output: '', error: `minishell: ${name}: command not found` };
}

function execute(line) {
  const parsed = tokenize(line);
  if (parsed.error) return { ...parsed, commands: [], stages: [] };
  const commands = [];
  let command = [];
  for (const token of parsed.tokens) {
    if (token.type === 'pipe') {
      if (!command.length) return { ...parsed, error: "minishell: syntax error near unexpected token '|'", commands: [], stages: [] };
      commands.push(command);
      command = [];
    } else command.push(token.value);
  }
  if (command.length) commands.push(command);
  else if (commands.length) return { ...parsed, error: "minishell: syntax error near unexpected token '|'", commands: [], stages: [] };
  let input = '';
  const stages = commands.map((words) => {
    const result = runCommand(words, input);
    input = result.output;
    return result;
  });
  return { ...parsed, commands, stages };
}

export default function ShellPipeline({ size = 'hero' }) {
  const [line, setLine] = useState('echo hi | wc -c');
  const [run, setRun] = useState(0);
  const [revealed, setRevealed] = useState(0);
  const [hover, setHover] = useState(-1);
  const result = useMemo(() => execute(line), [line]);
  const compact = size !== 'hero';

  useEffect(() => {
    if (reducedMotion()) {
      setRevealed(result.stages.length);
      return undefined;
    }
    setRevealed(0);
    const timers = result.stages.map((_, index) => window.setTimeout(() => setRevealed(index + 1), 260 * (index + 1)));
    return () => timers.forEach(window.clearTimeout);
  }, [result, run]);

  const error = result.error || result.stages.slice(0, revealed).map((stage) => stage.error).filter(Boolean).join('\n');
  const output = result.stages[Math.min(revealed, result.stages.length) - 1]?.output;

  return (
    <figure className="m-0 flex w-full flex-col text-ink" style={{ minHeight: size === 'hero' ? 450 : size === 'card' ? 200 : 126 }}>
      {size === 'row' ? <div className="mb-3 truncate font-mono text-[11px]">$ {line}</div> : <form className="flex items-center gap-3 border-b border-ink pb-3" onSubmit={(event) => { event.preventDefault(); setRun((value) => value + 1); }}>
        <span className="font-mono" aria-hidden="true">$</span>
        <input aria-label="Shell command line" className="min-w-0 flex-1 bg-transparent font-mono text-sm outline-offset-4" value={line} onChange={(event) => setLine(event.target.value)} maxLength={512} autoComplete="off" autoCapitalize="off" spellCheck={false} />
        <button type="submit" className="bg-ink px-3 py-1.5 font-mono text-xs text-page" style={{ clipPath: 'polygon(3px 0,calc(100% - 3px) 0,100% 3px,100% calc(100% - 3px),calc(100% - 3px) 100%,3px 100%,0 calc(100% - 3px),0 3px)' }}>Run</button>
      </form>}
      <div className={`grid items-start ${compact ? 'gap-x-2 gap-y-2' : 'mt-8 gap-x-6 gap-y-7'}`} style={{ gridTemplateColumns: 'max-content minmax(0,1fr)', marginTop: size === 'card' ? 14 : undefined }}>
        <span className="label pt-1 text-ink-soft" style={{ fontSize: 12 }}>Tokens</span>
        <div className="flex flex-wrap gap-1">
          {result.tokens.map((token, index) => <span key={index} onPointerEnter={() => setHover(index)} onPointerLeave={() => setHover(-1)} className={`max-w-full break-all px-1.5 py-1 font-mono ${compact ? 'text-[9px]' : 'text-xs'}`} style={{ background: token.type === 'pipe' ? 'transparent' : hover === index ? colours.ink : colours.faint, color: hover === index && token.type !== 'pipe' ? 'white' : colours.ink, outline: token.type === 'pipe' ? `1px solid ${colours.accent}` : 'none', outlineOffset: -1 }}>{token.raw || "''"}</span>)}
          {!result.tokens.length && <span className="font-mono text-xs text-ink-soft">∅</span>}
        </div>
        <span className="label pt-1 text-ink-soft" style={{ fontSize: 12 }}>Commands</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {result.commands.map((words, index) => <div key={index} className="flex min-w-0 items-center gap-1.5"><span className={`max-w-full break-all border px-2 py-1 font-mono ${compact ? 'text-[9px]' : 'text-xs'}`} style={{ color: index < revealed ? 'white' : colours.ink, background: index < revealed ? colours.ink : 'transparent', borderColor: index === revealed - 1 ? colours.accent : colours.pale }}>{words.map((word) => word || "''").join(' ')}</span>{index < result.commands.length - 1 && <span style={{ color: colours.accent }} aria-hidden="true">→</span>}</div>)}
        </div>
        <span className="label pt-1 text-ink-soft" style={{ fontSize: 12 }}>Output</span>
        <div className="flex min-w-0 items-start gap-2" aria-live={size === 'row' ? 'off' : 'polite'}><span className={`mt-1 inline-block shrink-0 ${compact ? 'h-[8px] w-[8px]' : 'mt-2 h-[14px] w-[14px]'}`} style={{ background: colours.accent }} aria-hidden="true" /><div className="min-w-0"><pre className={`whitespace-pre-wrap break-words font-mono ${compact ? 'text-xs' : 'text-3xl'}`} style={{ color: colours.ink }}>{output === undefined ? '·' : output || '∅'}</pre>{error && <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-xs text-ink-soft">{error}</pre>}</div></div>
      </div>
      {size === 'hero' && <figcaption className="mt-auto border-t border-line pt-4 text-xs text-ink-soft"><p className="label">A line → tokens → commands → pipe</p><p className="mt-3">Simulated commands: echo, cat, wc, rev, tr. Quotes keep words together.</p><p className="mt-2 font-mono">Try: cat sample.txt | tr a-z A-Z | rev</p></figcaption>}
    </figure>
  );
}
