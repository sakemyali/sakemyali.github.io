import { MorphLink, SectionHeading, useMorph } from "../../ui";
import IgiLink from "./IgiLink.jsx";

export default function Paper({ paper }) {
  const key = `post-${paper.slug}`;
  const page = `/writing/${paper.slug}`;
  const morph = useMorph(key);
  return (
    <>
      <div>
        <SectionHeading title="Papers" label="Published" />
      </div>
      <div style={morph.box} className="border-b border-line pb-6">
        <h3 style={morph.title} className="text-[18px] text-ink">
          <MorphLink to={page} morph={key} className="underline-offset-4 hover:underline">
            {paper.title}
          </MorphLink>
        </h3>
        <p className="mt-2 text-[13px] text-ink-soft">{paper.authors}</p>
        <p className="mt-1 text-[13px] text-ink-soft">{paper.venue}</p>
        <p className="mt-4 max-w-[640px] text-[14px] leading-relaxed text-ink-soft">{paper.desc}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <IgiLink url={paper.url} />
          <MorphLink to={page} morph={key} className="text-sm text-ink underline underline-offset-4 hover:decoration-accent hover:decoration-2">
            Chapter page →
          </MorphLink>
        </div>
      </div>
    </>
  );
}
