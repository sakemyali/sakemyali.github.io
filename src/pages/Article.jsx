import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Plan, Glitch, EvalBar, Footer, MorphLink, useMorph } from "../ui";
import { posts, person } from "../data";
import Block from "./project/Blocks";
import MirroredPairs from "./writing/MirroredPairs";
import NotFound from "./NotFound";

const grid = "lg:grid lg:grid-cols-[200px_minmax(0,560px)_200px] lg:justify-between lg:gap-x-12";

const toRows = (blocks) =>
  blocks.reduce((rows, block) => {
    if (block.type === "margin" && rows.length) rows[rows.length - 1].notes.push(block);
    else rows.push({ block, notes: [] });
    return rows;
  }, []);

function Note({ note, lit }) {
  return (
    <aside
      data-field-clear
      className={`mt-4 border-l-2 pl-3 lg:mt-0 lg:border-t lg:border-l-0 lg:pt-3 lg:pl-0 ${lit ? "border-ink" : "border-accent"}`}
    >
      <div className="label text-[12px] text-ink-soft">{note.key}</div>
      <p className={`mt-2 text-[13px] leading-relaxed ${lit ? "text-ink" : "text-ink-soft"}`}>{note.text}</p>
    </aside>
  );
}

export default function Article() {
  const { slug } = useParams();
  const [lit, setLit] = useState(null);
  const own = useMorph(`post-${slug}`);
  const index = posts.findIndex((post) => post.slug === slug);
  const post = posts[index];
  useEffect(() => {
    if (post) document.title = `${post.title} · Moulay Ali`;
  }, [post]);
  if (!post) return <NotFound />;
  const next = posts[index + 1];
  const rows = toRows(post.blocks);

  return (
    <>
      <EvalBar />
      <article style={own.box} className="mx-auto w-full max-w-[1440px] px-5 md:px-20">
        <div className="label flex justify-between pt-8 text-[12px] text-ink-soft">
          <MorphLink to="/writing" morph={`post-${post.slug}`} data-field-clear className="hover:text-ink">
            ← Writing
          </MorphLink>
          <span data-field-clear className="text-ink-faint">
            {post.no} / {String(posts.length).padStart(2, "0")}
          </span>
        </div>

        <header className={`${grid} mt-16`}>
          <Plan name="headline" carry className="lg:col-start-2">
            <div data-field-clear className="flex items-center gap-2 font-mono text-[12px] text-ink-soft">
              <span className="inline-block size-[6px] shrink-0 bg-accent" aria-hidden="true" />
              Notes · {post.tag.toLowerCase()} · {post.state.charAt(0) + post.state.slice(1).toLowerCase()}
            </div>
            <h1 style={own.title} data-field-clear className="mt-4 break-words text-[40px] leading-[1.05] tracking-[-0.02em] text-ink md:text-[64px]">
              <Glitch>{post.title}</Glitch>
            </h1>
            <p data-field-clear className="mt-6 text-[18px] leading-snug text-ink-soft">{post.dek}</p>
          </Plan>
        </header>

        <div className="mt-14 space-y-6">
          {rows.map((row, i) => {
            const key = row.notes.length ? i : null;
            const on = key !== null && lit === key;
            return (
              <div
                key={i}
                className={grid}
                onMouseEnter={key !== null ? () => setLit(key) : undefined}
                onMouseLeave={key !== null ? () => setLit(null) : undefined}
              >
                <div className={i === 0 ? "mb-8 max-w-[280px] lg:mb-0" : "hidden lg:block"}>
                  {i === 0 && (
                    <Plan name="figure">
                      <MirroredPairs
                        count={20}
                        height={90}
                        caption={
                          <>
                            Fig. 01 · Every draw and its mirror.
                            <br />
                            Hover a bar to see its pair.
                          </>
                        }
                      />
                    </Plan>
                  )}
                </div>
                <Plan name={`body/${row.block.type}`} className="min-w-0">
                  <Block block={row.block} />
                </Plan>
                <div className="space-y-6">
                  {row.notes.map((note) => (
                    <Plan key={note.key} name={`note/${note.key}`}>
                      <Note note={note} lit={on} />
                    </Plan>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className={`${grid} mt-24`}>
          <Plan name="next" className="border-t-2 border-ink pt-8 lg:col-start-2">
            {next && (
              <p data-field-clear className="text-[15px] text-ink">
                The next post is about {next.title.charAt(0).toLowerCase() + next.title.slice(1)}.
              </p>
            )}
            <p data-field-clear className="mt-4 text-[14px] text-ink-soft">
              To hear when it is out,{" "}
              <a href={`mailto:${person.email}`} className="text-ink underline underline-offset-4 hover:decoration-accent">
                email me
              </a>
              .
            </p>
          </Plan>
        </div>
      </article>
      <div className="mt-24">
        <Footer />
      </div>
    </>
  );
}
