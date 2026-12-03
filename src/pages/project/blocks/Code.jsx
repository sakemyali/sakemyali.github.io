import { useState } from "react";
import { twoDigits } from "../../shared/format.js";

function copyLines(lines, onCopied) {
  navigator.clipboard?.writeText(lines.join("\n")).then(onCopied, () => {});
}

function CodeLine({ line, index }) {
  return (
    <div className="flex">
      <span className="w-8 shrink-0 select-none text-[#96968F]">{twoDigits(index + 1)}</span>
      <code>{line || " "}</code>
    </div>
  );
}

export default function Code({ file, lines }) {
  const [copied, setCopied] = useState(false);
  return (
    <figure className="min-w-0 bg-ink text-[#EDEDE8]">
      <figcaption className="flex items-center justify-between border-b border-white/10 px-5 py-3 font-mono text-[12px]">
        <span className="min-w-0 break-all text-[#A9A9A3]">{file}</span>
        <button type="button" onClick={() => copyLines(lines, () => setCopied(true))} className="label ml-4 text-[12px] text-[#A9A9A3] hover:text-white">
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      <pre tabIndex={0} aria-label={`Code from ${file}`} className="overflow-x-auto px-5 py-4 font-mono text-[12px] leading-[1.75]" style={{ tabSize: 4 }}>
        {lines.map((line, index) => (
          <CodeLine key={index} line={line} index={index} />
        ))}
      </pre>
    </figure>
  );
}
