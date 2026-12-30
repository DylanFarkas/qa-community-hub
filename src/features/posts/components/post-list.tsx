import Link from "next/link";
import { MemberLink } from "@/features/members/components/member-link";
import { PostCard } from "@/features/posts/components/post-card";
import {
  PostClassification,
  PostTags,
  WaitingTime,
} from "@/features/posts/components/post-meta";
import type { FeedPost } from "@/features/posts/feed";
import { postPath } from "@/features/posts/paths";
import type { PostSummary } from "@/features/posts/queries";
import { formatDate } from "@/lib/format-date";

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

/** Solo los datos de una publicación, para listas con otros contenidos. */
export function PostListItem({ post, now }: { post: PostSummary; now: Date }) {
  return (
    <>
      <PostClassification post={post} />
      <h2 className="text-lg font-semibold break-words">
        <Link href={postPath(post.id)} className="hover:text-link">
          {post.title}
        </Link>
      </h2>
      <p className="text-sm text-muted-foreground">
        <MemberLink member={post.author} /> ·{" "}
        <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
        <WaitingTime post={post} now={now} />
      </p>
      <PostTags tags={post.tags} />
    </>
  );
}
