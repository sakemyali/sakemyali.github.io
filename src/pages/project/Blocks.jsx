import { useState } from "react";

function Code({ file, lines }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(lines.join("\n")).then(() => setCopied(true), () => {});
  };
  return (
    <figure className="min-w-0 bg-ink text-[#EDEDE8]">
      <figcaption className="flex items-center justify-between border-b border-white/10 px-5 py-3 font-mono text-[12px]">
        <span className="min-w-0 break-all text-[#A9A9A3]">{file}</span>
        <button type="button" onClick={copy} className="label ml-4 text-[12px] text-[#A9A9A3] hover:text-white">
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      <pre tabIndex={0} aria-label={`Code from ${file}`} className="overflow-x-auto px-5 py-4 font-mono text-[12px] leading-[1.75]" style={{ tabSize: 4 }}>
        {lines.map((line, i) => (
          <div key={i} className="flex">
            <span className="w-8 shrink-0 select-none text-[#96968F]">{String(i + 1).padStart(2, "0")}</span>
            <code>{line || " "}</code>
          </div>
        ))}
      </pre>
    </figure>
  );
}

function Numbers({ items }) {
  return (
    <div data-field-clear className="grid grid-cols-1 gap-6 border-t-2 border-ink pt-5 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.label}>
          <div className={`font-mono text-[28px] leading-none ${item.accent ? "text-accent" : "text-ink"}`}>{item.value}</div>
          <div className="mt-3 font-mono text-[12px] text-ink-soft">{item.label}</div>
        </div>
      ))}
    </div>
  );
}

function Rows({ rows, source }) {
  return (
    <div data-field-clear className="border-t border-line">
      {rows.map((row) => (
        <div key={row.file} className="grid grid-cols-1 gap-2 border-b border-line py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] md:gap-8">
          <span className="break-all font-mono text-[12px] text-ink">{row.file}</span>
          <span className="text-[14px] leading-relaxed text-ink-soft">{row.claim}</span>
          {source ? (
            <a href={`${source}/blob/HEAD/${row.file}`} target="_blank" rel="noreferrer" className="label text-[12px] text-ink-soft hover:text-ink">
              Open ↗
            </a>
          ) : (
            <span className="label text-[12px] text-ink-faint">Private</span>
          )}
        </div>
      ))}
    </div>
  );
}

function List({ items }) {
  return (
    <ul data-field-clear className="max-w-[60ch] border-t border-line">
      {items.map((item) => (
        <li key={item} className="flex items-baseline gap-3 border-b border-line py-3 text-[14px] text-ink">
          <span className="inline-block size-[6px] shrink-0 bg-ink-faint" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

export default function Block({ block, source }) {
  switch (block.type) {
    case "p":
      return <p data-field-clear className="max-w-[60ch] text-[15px] leading-[1.75] text-ink-soft">{block.text}</p>;
    case "code":
      return <Code file={block.file} lines={block.lines} />;
    case "numbers":
      return <Numbers items={block.items} />;
    case "rows":
      return <Rows rows={block.rows} source={source} />;
    case "list":
      return <List items={block.items} />;
    case "formula":
      return <div tabIndex={0} className="overflow-x-auto bg-pale px-5 py-5 font-mono text-[15px] whitespace-pre text-ink">{block.text}</div>;
    case "margin":
      return <p data-field-clear className="max-w-[60ch] font-mono text-[12px] leading-relaxed text-ink-soft">{block.text}</p>;
    default:
      return null;
  }
}
