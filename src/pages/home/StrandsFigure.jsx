import MonthTicks from "./MonthTicks.jsx";

export default function StrandsFigure({ focus }) {
  return (
    <div className="mb-10">
      <div data-grid-figure="experience" data-grid-focus={focus ?? undefined} aria-hidden="true" className="h-[135px] w-full md:aspect-[3/1] md:h-auto" />
      <MonthTicks />
      <p className="mt-3 text-sm text-ink-soft">Each strand is one role across 2026; strands twist together where roles overlap.</p>
    </div>
  );
}
