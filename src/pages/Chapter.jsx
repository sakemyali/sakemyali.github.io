import { useEffect } from "react";
import { Footer, Plan, useMorph } from "../ui";
import { paper } from "../data";
import { WRAP } from "./shared/layout.js";
import BackBar from "./shared/BackBar.jsx";
import { ARTICLE_GRID } from "./article/layout.js";
import Headline from "./article/Headline.jsx";
import { MetaCell } from "./project/Meta.jsx";
import IgiLink from "./writing/IgiLink.jsx";

const KEY = `post-${paper.slug}`;
const DOI_HOST = "https://doi.org/";

export default function Chapter() {
  const own = useMorph(KEY);
  useEffect(() => {
    document.title = `${paper.title} · Ali Sakurai El Idrissi`;
  }, []);

  return (
    <>
      <article style={own.box} data-grid-zone="article" className={WRAP}>
        <BackBar to="/writing" morph={KEY} label="Writing" />
        <Headline eyebrow="Book chapter · Published" title={paper.title} dek={paper.authors} morph={own} />
        <div className={`${ARTICLE_GRID} mt-14`}>
          <div className="min-w-0 lg:col-start-2">
            <Plan name="meta">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-6 border-t-2 border-ink pt-4">
                <MetaCell label="Book" value={paper.book} className="col-span-2" />
                <MetaCell label="Chapter" value={paper.chapter} />
                <MetaCell label="Pages" value={paper.pages} />
                <MetaCell label="Publisher" value={paper.publisher} />
                <MetaCell label="Year" value={paper.year} />
                <MetaCell label="DOI" value={paper.url.replace(DOI_HOST, "")} className="col-span-2" />
              </dl>
            </Plan>
            <Plan name="summary" className="mt-10">
              <p className="text-[15px] leading-relaxed text-ink-soft">{paper.desc}</p>
            </Plan>
            <Plan name="read" className="mt-10">
              <IgiLink url={paper.url} />
            </Plan>
          </div>
        </div>
      </article>
      <div data-grid-zone="contact" className="mt-24">
        <Footer />
      </div>
    </>
  );
}
