import PostRow from "./PostRow.jsx";
import { POST_COLS } from "./layout.js";

export default function PostList({ posts }) {
  return (
    <>
      <div className={`label hidden pb-3 text-ink-faint lg:grid ${POST_COLS}`}>
        <span />
        <span>No.</span>
        <span>Post</span>
        <span>About</span>
      </div>
      <ul className="grid auto-rows-fr border-t-2 border-ink">
        {posts.map((post) => (
          <PostRow key={post.slug} post={post} />
        ))}
      </ul>
    </>
  );
}
