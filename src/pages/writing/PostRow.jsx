import { Tag, MorphLink, useMorph } from "../../ui";
import { FIGURES } from "./figures.js";

export default function PostRow({ post }) {
  const morph = useMorph(`post-${post.slug}`);
  const Figure = FIGURES[post.figure];
  return (
    <li className="border-b border-line">
      <MorphLink
        to={`/writing/${post.slug}`}
        morph={`post-${post.slug}`}
        style={morph.box}
        className="group grid grid-cols-1 gap-3 py-6 md:grid-cols-[40px_minmax(0,1fr)_auto_80px] md:gap-4"
      >
        <span className="label text-[12px] text-ink-faint">{post.no}</span>
        <div>
          <h2 style={morph.title} className="block text-[20px] text-ink underline-offset-4 group-hover:underline">
            {post.title}
          </h2>
          <span className="mt-2 block text-[14px] text-ink-soft">{post.dek}</span>
        </div>
        <span className="whitespace-nowrap">
          <Tag>{post.tag}</Tag>
        </span>
        <span className="label text-[12px] text-ink-faint md:text-right">{post.state}</span>
      </MorphLink>
      {Figure && (
        <div data-grid-skip="" className="@container max-w-[280px] pb-8 md:ml-14">
          <Figure />
        </div>
      )}
    </li>
  );
}
