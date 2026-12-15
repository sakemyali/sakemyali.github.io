import { useEffect, useRef } from 'react';

function Intro({ hero }) {
  return (
    <div className="text-white/60">
      <p>A CLI for the 42 API.</p>
      <p className="mt-2">Type help, me, campus or friends.</p>
      {hero && <p className="mt-4 text-white/55">You are mosakura. Friends in the sample: fictional-rook, fictional-fern.</p>}
    </div>
  );
}

export function CommandLog({ history, hero }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [history]);

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" role="log" aria-label="Japonette command output" aria-live="polite" tabIndex={0}>
      {!history.length && <Intro hero={hero} />}
      {history.map((entry, index) => <div key={index} className="mb-5"><p className="break-words">$ {entry.command}</p><pre className="mt-2 whitespace-pre-wrap break-words leading-relaxed text-white/65">{entry.output}</pre></div>)}
    </div>
  );
}
