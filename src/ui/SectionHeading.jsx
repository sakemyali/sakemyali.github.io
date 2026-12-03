export function SectionHeading({ title, label }) {
  return (
    <div>
      <h2 className="m-0 text-[40px] font-normal leading-[1.05] tracking-[-0.02em] text-ink">{title}</h2>
      {label && <p className="label mt-3 text-ink-faint">{label}</p>}
    </div>
  )
}
