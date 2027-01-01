import { Plan } from "../../ui";
import PostList from "./PostList.jsx";

export default function Posts({ posts }) {
  if (posts.length === 0) {
    return (
      <Plan name="posts" className="mt-10 border-t-2 border-ink pt-8">
        <p className="text-[15px] text-ink-soft">Nothing is published yet.</p>
      </Plan>
    );
  }
  return (
    <Plan name="posts" className="mt-10 border-t-2 border-ink pt-8">
      <PostList posts={[...posts].reverse()} />
    </Plan>
  );
}
