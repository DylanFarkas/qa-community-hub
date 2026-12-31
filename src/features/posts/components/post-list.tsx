import { PostCard } from "@/features/posts/components/post-card";
import type { FeedPost } from "@/features/posts/feed";

type PostListProps = {
  posts: FeedPost[];
  now: Date;
  /** Quien consulta. */
  userId: string;
};

export function PostList({ posts, now, userId }: PostListProps) {
  return (
    <ul aria-label="Publicaciones" className="flex flex-col gap-4">
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard post={post} now={now} isOwn={post.author.id === userId} />
        </li>
      ))}
    </ul>
  );
}
