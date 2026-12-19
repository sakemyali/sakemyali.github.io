import { Glitch, GlitchBox, Notch, MorphLink, useMorph } from "../../ui";
import { setMorphKey } from "../../lib/morph.js";
import { sentenceCase } from "../shared/format.js";
import MirroredPairs from "./MirroredPairs";
import { FIGURES } from "./figures.js";

export default function Featured({ post }) {
  const morph = useMorph(`post-${post.slug}`);
  const Figure = FIGURES[post.figure];
  return (
    <div style={morph.box} className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <GlitchBox className="min-w-0">
        {Figure ? <Figure /> : <MirroredPairs count={28} height={200} />}
      </GlitchBox>
      <div>
        <div className="flex items-center gap-2 font-mono text-[12px] text-ink-soft">
          <span className="inline-block size-[6px] shrink-0 bg-accent" aria-hidden="true" />
          {post.no} · {post.tag.toLowerCase()} · {sentenceCase(post.state)}
        </div>
        <h2 style={morph.title} className="mt-4 text-[32px] leading-tight break-words text-ink md:text-[40px]">
          <MorphLink to={`/writing/${post.slug}`} morph={`post-${post.slug}`}>
            <Glitch>{post.title}</Glitch>
          </MorphLink>
        </h2>
        <p className="mt-4 max-w-[440px] text-[15px] leading-relaxed text-ink-soft">{post.dek}</p>
        <div className="mt-6">
          <Notch to={`/writing/${post.slug}`} size="md" tone="ink" onClick={() => setMorphKey(`post-${post.slug}`)}>
            Read
          </Notch>
        </div>
      </div>
    </div>
  );
}
