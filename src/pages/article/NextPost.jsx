import { MorphLink, Plan } from "../../ui";
import { lowerFirst } from "../shared/format.js";
import EmailLink from "../shared/EmailLink.jsx";
import { ARTICLE_GRID } from "./layout.js";

function NextLink({ post }) {
  return (
    <p className="text-[15px] text-ink">
      The next post is about{" "}
      <MorphLink to={`/writing/${post.slug}`} morph={`post-${post.slug}`} className="underline underline-offset-4 hover:decoration-accent hover:decoration-2">
        {lowerFirst(post.title)}
      </MorphLink>
      .
    </p>
  );
}

export default function NextPost({ next }) {
  return (
    <div className={`${ARTICLE_GRID} mt-24`}>
      <Plan name="next" className="border-t-2 border-ink pt-8 lg:col-start-2">
        {next ? (
          <NextLink post={next} />
        ) : (
          <p className="mt-4 text-[14px] text-ink-soft">
            To hear when it is out,{" "}
            <EmailLink />
            .
          </p>
        )}
      </Plan>
    </div>
  );
}
