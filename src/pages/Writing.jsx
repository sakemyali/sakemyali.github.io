import { useEffect } from "react";
import { Plan, Glitch, Footer } from "../ui";
import { posts, paper } from "../data";
import { WRAP } from "./shared/layout.js";
import EmailLink from "./shared/EmailLink.jsx";
import Featured from "./writing/Featured.jsx";
import PostList from "./writing/PostList.jsx";
import Paper from "./writing/Paper.jsx";

export default function Writing() {
  const [featured, ...rest] = posts;
  useEffect(() => {
    document.title = "Writing · Moulay Ali";
  }, []);
  return (
    <>
      <div className={WRAP}>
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
              <EmailLink />
              .
            </p>
          </Plan>
        </div>

        <Plan name="featured" className="mt-10 border-t-2 border-ink pt-8">
          <Featured post={featured} />
        </Plan>

        <Plan name="posts" className="mt-20">
          <PostList posts={rest} />
        </Plan>

        <Plan name="papers" className="mt-24 grid grid-cols-1 gap-8 border-t border-line pt-8 md:grid-cols-[260px_minmax(0,1fr)]">
          <Paper paper={paper} />
        </Plan>
      </div>
      <div className="mt-24">
        <Footer />
      </div>
    </>
  );
}
