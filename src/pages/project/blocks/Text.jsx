export function Paragraph({ text }) {
  return <p data-field-clear className="max-w-[60ch] text-[15px] leading-[1.75] text-ink-soft">{text}</p>;
}

export function Formula({ text }) {
  return <div tabIndex={0} className="overflow-x-auto bg-pale px-5 py-5 font-mono text-[15px] whitespace-pre text-ink">{text}</div>;
}

export function MarginNote({ text }) {
  return <p data-field-clear className="max-w-[60ch] font-mono text-[12px] leading-relaxed text-ink-soft">{text}</p>;
}
