import { useRef } from "react";
import { GlitchBox, MorphLink, useMorph } from "../../ui";
import { sentenceCase } from "../shared/format.js";
import { FIGURES } from "./figures.js";
import { POST_COLS } from "./layout.js";

function PostFacts({ post }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-ink-soft">{post.dek}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="notch notch-sm inline-flex h-6 items-center px-2 font-mono text-xs text-ink-soft">{post.tag.toLowerCase()}</span>
        <span className="font-mono text-sm text-ink">{sentenceCase(post.state)}</span>
        <span className="text-sm text-ink underline underline-offset-4 group-hover:decoration-accent group-hover:decoration-2">Read →</span>
      </div>
    </div>
  );
}

export default function PostRow({ post }) {
  const link = useRef(null);
  const morph = useMorph(`post-${post.slug}`);
  const Figure = FIGURES[post.figure];
  return (
    <li
      style={morph.box}
      onClick={(event) => event.target.closest("a") || link.current.click()}
      className="group cursor-pointer border-b border-line"
    >
      <div className={`grid content-start gap-4 py-6 ${POST_COLS}`}>
        <div className="flex items-baseline gap-4 lg:contents">
          <span className="label text-ink-soft lg:col-start-2">{post.no}</span>
          <h2 style={morph.title} className="text-lg text-ink underline-offset-4 group-hover:underline">
            <MorphLink ref={link} to={`/writing/${post.slug}`} morph={`post-${post.slug}`}>
              {post.title}
            </MorphLink>
          </h2>
        </div>
        <PostFacts post={post} />
        {Figure && (
          <div data-grid-skip="" className="w-full max-w-[240px] md:col-start-1 md:row-[1/span_2] md:max-w-none lg:row-[1]">
            <GlitchBox className="w-full">
              <Figure size="row" />
            </GlitchBox>
          </div>
        )}
      </div>
    </li>
  );
}
