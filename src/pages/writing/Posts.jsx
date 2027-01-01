import { Plan } from "../../ui";
import Featured from "./Featured.jsx";
import PostList from "./PostList.jsx";

export default function Posts({ posts }) {
  if (posts.length === 0) {
    return (
      <Plan name="posts" className="mt-10 border-t-2 border-ink pt-8">
        <p className="text-[15px] text-ink-soft">Nothing is published yet.</p>
      </Plan>
    );
  }
  const [featured, ...rest] = [...posts].reverse();
  return (
    <>
      <Plan name="featured" className="mt-10 border-t-2 border-ink pt-8">
        <Featured post={featured} />
      </Plan>
      {rest.length > 0 && (
        <Plan name="posts" className="mt-20">
          <PostList posts={rest} />
        </Plan>
      )}
    </>
  );
}
