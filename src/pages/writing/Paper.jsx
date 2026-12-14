import { SectionHeading } from "../../ui";

export default function Paper({ paper }) {
  return (
    <>
      <div>
        <SectionHeading title="Papers" label="In production" />
      </div>
      <div className="border-b border-line pb-6">
        <h3 className="text-[18px] text-ink">{paper.title}</h3>
        <p className="mt-2 text-[13px] text-ink-soft">{paper.authors}</p>
        <p className="mt-1 text-[13px] text-ink-soft">{paper.venue}</p>
        <p className="mt-4 max-w-[640px] text-[14px] leading-relaxed text-ink-soft">{paper.desc}</p>
      </div>
    </>
  );
}
