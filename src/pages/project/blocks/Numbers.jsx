function NumberCell({ item }) {
  return (
    <div>
      <div className={`font-mono text-[28px] leading-none ${item.accent ? "text-accent" : "text-ink"}`}>{item.value}</div>
      <div className="mt-3 font-mono text-[12px] text-ink-soft">{item.label}</div>
    </div>
  );
}

export default function Numbers({ items }) {
  return (
    <div data-field-clear className="grid grid-cols-1 gap-6 border-t-2 border-ink pt-5 sm:grid-cols-3">
      {items.map((item) => (
        <NumberCell key={item.label} item={item} />
      ))}
    </div>
  );
}
