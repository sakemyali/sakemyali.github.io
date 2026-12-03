const INITIALS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

export default function MonthTicks() {
  return (
    <div aria-hidden="true" className="grid grid-cols-12">
      {INITIALS.map((initial, month) => (
        <span key={month} className="label border-l border-line pt-1 pl-1 text-ink-faint">
          {initial}
        </span>
      ))}
    </div>
  );
}
