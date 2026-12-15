import { useEffect } from "react";
import { Plan, Glitch, Footer } from "../ui";
import { posts, paper } from "../data";
import { WRAP } from "./shared/layout.js";
import EmailLink from "./shared/EmailLink.jsx";
import Posts from "./writing/Posts.jsx";
import Paper from "./writing/Paper.jsx";

export default function Writing() {
  useEffect(() => {
    document.title = "Writing · Ali Sakurai El Idrissi";
  }, []);
  return (
    <>
      <div className={WRAP} data-grid-zone="writing">
        <Plan name="title" as="header" className="pt-16">
          <h1 className="text-[64px] leading-none tracking-[-0.02em] text-ink md:text-[88px]">
            <Glitch>Writing</Glitch>
          </h1>
        </Plan>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <Plan name="statement">
            <p className="max-w-[480px] text-[18px] leading-snug text-ink">
              Notes on the problems I ran into in these projects, one idea per post, with the code that goes with it.
            </p>
          </Plan>
          <Plan name="contact">
            <p className="text-[14px] text-ink-soft">
              To hear when a post is out,{" "}
              <EmailLink />
              .
            </p>
          </Plan>
        </div>

        <Posts posts={posts} />

        <Plan name="papers" className="mt-24 grid grid-cols-1 gap-8 border-t border-line pt-8 md:grid-cols-[260px_minmax(0,1fr)]">
          <Paper paper={paper} />
        </Plan>
      </div>
      <div data-grid-zone="contact" className="mt-24">
        <Footer />
      </div>
    </>
  );
}
