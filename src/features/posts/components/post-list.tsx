import Link from "next/link";
import { MemberLink } from "@/features/members/components/member-link";
import {
  PostClassification,
  PostTags,
  WaitingTime,
} from "@/features/posts/components/post-meta";
import { postPath } from "@/features/posts/paths";
import type { PostSummary } from "@/features/posts/queries";
import { formatDate } from "@/lib/format-date";

export function PostList({
  posts,
  now,
}: {
  posts: PostSummary[];
  now: Date;
}) {
  return (
    <ul aria-label="Publicaciones" className="divide-y border-y">
      {posts.map((post) => (
        <li key={post.id} className="flex flex-col gap-2 py-4">
          <PostListItem post={post} now={now} />
        </li>
      ))}
    </ul>
  );
}

export function PostListItem({ post, now }: { post: PostSummary; now: Date }) {
  return (
    <>
      <PostClassification post={post} />
      <h2 className="text-lg font-semibold break-words">
        <Link href={postPath(post.id)} className="hover:text-primary">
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
