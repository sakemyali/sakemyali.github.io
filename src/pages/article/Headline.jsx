import { Plan, Glitch } from "../../ui";
import { sentenceCase } from "../shared/format.js";
import { ARTICLE_GRID } from "./layout.js";

export default function Headline({ post, morph }) {
  return (
    <header className={`${ARTICLE_GRID} mt-16`}>
      <Plan name="headline" carry className="lg:col-start-2">
        <div data-field-clear className="flex items-center gap-2 font-mono text-[12px] text-ink-soft">
          <span className="inline-block size-[6px] shrink-0 bg-accent" aria-hidden="true" />
          Notes · {post.tag.toLowerCase()} · {sentenceCase(post.state)}
        </div>
        <h1 style={morph.title} data-field-clear className="mt-4 break-words text-[40px] leading-[1.05] tracking-[-0.02em] text-ink md:text-[64px]">
          <Glitch>{post.title}</Glitch>
        </h1>
        <p data-field-clear className="mt-6 text-[18px] leading-snug text-ink-soft">{post.dek}</p>
      </Plan>
    </header>
  );
}
