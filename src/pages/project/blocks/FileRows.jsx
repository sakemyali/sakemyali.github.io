function SourceLink({ source, file }) {
  if (!source) return <span className="label text-[12px] text-ink-faint">Private</span>;
  return (
    <a href={`${source}/blob/HEAD/${file}`} target="_blank" rel="noreferrer" className="label text-[12px] text-ink-soft hover:text-ink">
      Open ↗
    </a>
  );
}

function FileRow({ row, source }) {
  return (
    <div className="grid grid-cols-1 gap-2 border-b border-line py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] md:gap-8">
      <span className="break-all font-mono text-[12px] text-ink">{row.file}</span>
      <span className="text-[14px] leading-relaxed text-ink-soft">{row.claim}</span>
      <SourceLink source={source} file={row.file} />
    </div>
  );
}

export default function FileRows({ rows, source }) {
  return (
    <div data-field-clear className="border-t border-line">
      {rows.map((row) => (
        <FileRow key={row.file} row={row} source={source} />
      ))}
    </div>
  );
}
