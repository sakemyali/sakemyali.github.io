export default function Table({ head, rows }) {
  return (
    <div tabIndex={0} role="region" aria-label={`Table: ${head.join(", ")}`} className="overflow-x-auto border-t-2 border-ink">
      <table className="w-full font-mono text-[12px] text-ink">
        <thead>
          <tr className="border-b border-line text-left text-ink-soft">
            {head.map((cell) => (
              <th key={cell} scope="col" className="px-3 py-3 align-bottom font-normal">{cell}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="border-b border-line">
              {row.map((cell, index) => (
                <td key={index} className={`px-3 py-3 align-top ${/^[\d.,]+( \[|$)/.test(cell) ? "whitespace-nowrap" : ""}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
