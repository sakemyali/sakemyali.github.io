import { useState } from 'react';
import { colours } from '../../lib/pixel.js';
import { commandStyle, LABEL_STYLE, outputText, tokenStyle } from './styles.js';

function Tokens({ tokens, compact }) {
  const [hover, setHover] = useState(-1);
  return (
    <div className="flex flex-wrap gap-1">
      {tokens.map((token, index) => <span key={index} onPointerEnter={() => setHover(index)} onPointerLeave={() => setHover(-1)} className={`max-w-full break-all px-1.5 py-1 font-mono ${compact ? 'text-[9px]' : 'text-xs'}`} style={tokenStyle(token.type === 'pipe', hover === index)}>{token.raw || "''"}</span>)}
      {!tokens.length && <span className="font-mono text-xs text-ink-soft">∅</span>}
    </div>
  );
}

function Commands({ commands, revealed, compact }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {commands.map((words, index) => <div key={index} className="flex min-w-0 items-center gap-1.5"><span className={`max-w-full break-all border px-2 py-1 font-mono ${compact ? 'text-[9px]' : 'text-xs'}`} style={commandStyle(index, revealed)}>{words.map((word) => word || "''").join(' ')}</span>{index < commands.length - 1 && <span style={{ color: colours.accent }} aria-hidden="true">→</span>}</div>)}
    </div>
  );
}

function Output({ output, error, compact, live }) {
  return (
    <div className="flex min-w-0 items-start gap-2" aria-live={live}>
      <span className={`mt-1 inline-block shrink-0 ${compact ? 'h-[8px] w-[8px]' : 'mt-2 h-[14px] w-[14px]'}`} style={{ background: colours.accent }} aria-hidden="true" />
      <div className="min-w-0">
        <pre className={`whitespace-pre-wrap break-words font-mono ${compact ? 'text-xs' : 'text-3xl'}`} style={{ color: colours.ink }}>{outputText(output)}</pre>
        {error && <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-xs text-ink-soft">{error}</pre>}
      </div>
    </div>
  );
}

export function Stages({ size, result, revealed, output, error }) {
  const compact = size !== 'hero';
  return (
    <div className={`grid items-start ${compact ? 'gap-x-2 gap-y-2' : 'mt-8 gap-x-6 gap-y-7'}`} style={{ gridTemplateColumns: 'max-content minmax(0,1fr)', marginTop: size === 'card' ? 14 : undefined }}>
      <span className="label pt-1 text-ink-soft" style={LABEL_STYLE}>Tokens</span>
      <Tokens tokens={result.tokens} compact={compact} />
      <span className="label pt-1 text-ink-soft" style={LABEL_STYLE}>Commands</span>
      <Commands commands={result.commands} revealed={revealed} compact={compact} />
      <span className="label pt-1 text-ink-soft" style={LABEL_STYLE}>Output</span>
      <Output output={output} error={error} compact={compact} live={size === 'row' ? 'off' : 'polite'} />
    </div>
  );
}
