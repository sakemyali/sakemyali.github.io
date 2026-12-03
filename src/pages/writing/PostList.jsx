import PostRow from "./PostRow.jsx";

export default function PostList({ posts }) {
  return (
    <>
      <div data-field-clear className="label hidden grid-cols-[40px_minmax(0,1fr)_auto_80px] gap-4 border-b border-line pb-3 text-[12px] text-ink-faint md:grid">
        <span>No.</span>
        <span>Post</span>
        <span>About</span>
        <span className="text-right">State</span>
      </div>
      <ul>
        {posts.map((post) => (
          <PostRow key={post.slug} post={post} />
        ))}
      </ul>
    </>
  );
}
