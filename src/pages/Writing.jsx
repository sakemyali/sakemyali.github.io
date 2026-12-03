import { useEffect } from "react";
import { Plan, Glitch, GlitchBox, Notch, Tag, Footer, SectionHeading, MorphLink, useMorph } from "../ui";
import { posts, paper, person } from "../data";
import { setMorphKey } from "../lib/morph.js";
import MirroredPairs from "./writing/MirroredPairs";

const wrap = "mx-auto w-full max-w-[1440px] px-5 md:px-20";

const sentence = (text) => text.charAt(0) + text.slice(1).toLowerCase();

function Featured({ post }) {
  const morph = useMorph(`post-${post.slug}`);
  return (
    <div style={morph.box} className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <GlitchBox className="min-w-0">
        <MirroredPairs count={28} height={200} />
      </GlitchBox>
      <div>
        <div data-field-clear className="flex items-center gap-2 font-mono text-[12px] text-ink-soft">
          <span className="inline-block size-[6px] shrink-0 bg-accent" aria-hidden="true" />
          {post.no} · {post.tag.toLowerCase()} · {sentence(post.state)}
        </div>
        <h2 style={morph.title} data-field-clear className="mt-4 text-[32px] leading-tight break-words text-ink md:text-[40px]">
          <MorphLink to={`/writing/${post.slug}`} morph={`post-${post.slug}`}>
            <Glitch>{post.title}</Glitch>
          </MorphLink>
        </h2>
        <p data-field-clear className="mt-4 max-w-[440px] text-[15px] leading-relaxed text-ink-soft">{post.dek}</p>
        <div className="mt-6">
          <Notch to={`/writing/${post.slug}`} size="md" tone="ink" onClick={() => setMorphKey(`post-${post.slug}`)}>
            Read
          </Notch>
        </div>
      </div>
    </div>
  );
}

function Row({ post }) {
  const morph = useMorph(`post-${post.slug}`);
  return (
    <li className="border-b border-line">
      <MorphLink
        to={`/writing/${post.slug}`}
        morph={`post-${post.slug}`}
        style={morph.box}
        data-field-clear
        className="group grid grid-cols-1 gap-3 py-6 md:grid-cols-[40px_minmax(0,1fr)_auto_80px] md:gap-4"
      >
        <span className="label text-[12px] text-ink-faint">{post.no}</span>
        <span>
          <span style={morph.title} className="block text-[20px] text-ink underline-offset-4 group-hover:underline">
            {post.title}
          </span>
          <span className="mt-2 block text-[14px] text-ink-soft">{post.dek}</span>
        </span>
        <span className="whitespace-nowrap">
          <Tag>{post.tag}</Tag>
        </span>
        <span className="label text-[12px] text-ink-faint md:text-right">{post.state}</span>
      </MorphLink>
    </li>
  );
}

export default function Writing() {
  const [featured, ...rest] = posts;
  useEffect(() => {
    document.title = "Writing · Moulay Ali";
  }, []);
  return (
    <>
      <div className={wrap}>
        <Plan name="title" as="header" className="pt-16">
          <h1 data-field-clear className="text-[64px] leading-none tracking-[-0.02em] text-ink md:text-[88px]">
            <Glitch>Writing</Glitch>
          </h1>
        </Plan>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <Plan name="statement">
            <p data-field-clear className="max-w-[480px] text-[18px] leading-snug text-ink">
              Notes on the problems inside the projects. One idea per post, with the code that shows it.
            </p>
          </Plan>
          <Plan name="contact">
            <p data-field-clear className="text-[14px] text-ink-soft">
              To hear when a post is out,{" "}
              <a href={`mailto:${person.email}`} className="text-ink underline underline-offset-4 hover:decoration-accent">
                email me
              </a>
              .
            </p>
          </Plan>
        </div>

        <Plan name="featured" className="mt-10 border-t-2 border-ink pt-8">
          <Featured post={featured} />
        </Plan>

        <Plan name="posts" className="mt-20">
          <div data-field-clear className="label hidden grid-cols-[40px_minmax(0,1fr)_auto_80px] gap-4 border-b border-line pb-3 text-[12px] text-ink-faint md:grid">
            <span>No.</span>
            <span>Post</span>
            <span>About</span>
            <span className="text-right">State</span>
          </div>
          <ul>
            {rest.map((post) => (
              <Row key={post.slug} post={post} />
            ))}
          </ul>
        </Plan>

        <Plan name="papers" className="mt-24 grid grid-cols-1 gap-8 border-t border-line pt-8 md:grid-cols-[260px_minmax(0,1fr)]">
          <div data-field-clear>
            <SectionHeading title="Papers" label="In submission" />
          </div>
          <div data-field-clear className="border-b border-line pb-6">
            <h3 className="text-[18px] text-ink">{paper.title}</h3>
            <p className="mt-2 text-[13px] text-ink-soft">{paper.venue}</p>
            <p className="mt-4 max-w-[640px] text-[14px] leading-relaxed text-ink-soft">{paper.desc}</p>
          </div>
        </Plan>
      </div>
      <div className="mt-24">
        <Footer />
      </div>
    </>
  );
}
