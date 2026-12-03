export default function WorkProofs({ proofs, isOpen }) {
  return (
    <div
      inert={!isOpen}
      className={`overflow-clip transition-[block-size,opacity] duration-[360ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${isOpen ? "opacity-100" : "opacity-0"}`}
      style={{ interpolateSize: "allow-keywords", blockSize: isOpen ? "auto" : 0 }}
    >
      <ul data-field-clear="" className="mb-8 divide-y divide-line border-y border-line lg:ml-[288px] lg:mr-[192px]">
        {proofs.slice(0, 3).map((proof) => (
          <li key={proof.file} className="grid gap-1 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6">
            <span className="font-mono text-xs break-all text-ink-soft">{proof.file}</span>
            <span className="text-sm text-ink">{proof.claim}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
