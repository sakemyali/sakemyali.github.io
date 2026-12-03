export default function Note({ note, lit }) {
  return (
    <aside
      data-field-clear
      className={`mt-4 border-l-2 pl-3 lg:mt-0 lg:border-t lg:border-l-0 lg:pt-3 lg:pl-0 ${lit ? "border-ink" : "border-accent"}`}
    >
      <div className="label text-[12px] text-ink-soft">{note.key}</div>
      <p className={`mt-2 text-[13px] leading-relaxed ${lit ? "text-ink" : "text-ink-soft"}`}>{note.text}</p>
    </aside>
  );
}
