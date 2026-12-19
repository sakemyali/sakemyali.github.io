export function Paragraph({ text }) {
  return <p className="max-w-[60ch] text-[15px] leading-[1.75] text-ink-soft">{text}</p>;
}

export function Formula({ text }) {
  return <div tabIndex={0} className="overflow-x-auto px-5 py-5 font-mono text-[15px] whitespace-pre text-ink">{text}</div>;
}

export function MarginNote({ text }) {
  return <p className="max-w-[60ch] font-mono text-[12px] leading-relaxed text-ink-soft">{text}</p>;
}

export function Heading({ text }) {
  return <h2 className="pt-8 text-[26px] text-ink">{text}</h2>;
}
