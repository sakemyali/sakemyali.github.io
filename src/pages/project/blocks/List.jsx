export default function List({ items }) {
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
