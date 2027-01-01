import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { EvalBar, Footer, Plan, useMorph } from "../ui";
import { posts } from "../data";
import { WRAP } from "./shared/layout.js";
import { sentenceCase } from "./shared/format.js";
import BackBar from "./shared/BackBar.jsx";
import { FIGURES } from "./writing/figures.js";
import { ARTICLE_GRID } from "./article/layout.js";
import toRows from "./article/toRows.js";
import Headline from "./article/Headline.jsx";
import ArticleRow from "./article/ArticleRow.jsx";
import NextPost from "./article/NextPost.jsx";
import NotFound from "./NotFound";

export default function Article() {
  const { slug } = useParams();
  const [lit, setLit] = useState(null);
  const own = useMorph(`post-${slug}`);
  const index = posts.findIndex((post) => post.slug === slug);
  const post = posts[index];
  useEffect(() => {
    if (post) document.title = `${post.title} · Ali Sakurai El Idrissi`;
  }, [post]);
  if (!post) return <NotFound />;
  const Figure = FIGURES[post.figure];

  return (
    <>
      <EvalBar />
      <article style={own.box} data-grid-zone="article" className={WRAP}>
        <BackBar to="/writing" morph={`post-${post.slug}`} label="Writing" number={post.no} total={posts.length} />
        <Headline eyebrow={`Notes · ${post.tag.toLowerCase()} · ${sentenceCase(post.state)}`} title={post.title} dek={post.dek} morph={own} />
        {Figure && (
          <div className={`${ARTICLE_GRID} mt-14`}>
            <Plan name="figure" data-grid-skip="" className="min-w-0 lg:col-start-2">
              <Figure />
            </Plan>
          </div>
        )}
        <div className="mt-14 space-y-6">
          {toRows(post.blocks).map((row, rowIndex) => (
            <ArticleRow key={rowIndex} row={row} index={rowIndex} litIndex={lit} onLight={setLit} />
          ))}
        </div>
        <NextPost next={posts[index + 1]} />
      </article>
      <div data-grid-zone="contact" className="mt-24">
        <Footer />
      </div>
    </>
  );
}
