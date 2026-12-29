import Link from "next/link";
import {
  PostClassification,
  PostTags,
} from "@/features/posts/components/post-meta";
import { postPath } from "@/features/posts/paths";
import type { PostSummary } from "@/features/posts/queries";
import { formatDate } from "@/lib/format-date";

export function PostList({ posts }: { posts: PostSummary[] }) {
  return (
    <ul aria-label="Publicaciones" className="divide-y border-y">
      {posts.map((post) => (
        <li key={post.id} className="flex flex-col gap-2 py-4">
          <PostClassification post={post} />
          <h2 className="text-lg font-semibold break-words">
            <Link href={postPath(post.id)} className="hover:text-primary">
              {post.title}
            </Link>
          </h2>
          <p className="text-sm text-muted-foreground">
            {post.author.fullName} ·{" "}
            <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
          </p>
          <PostTags tags={post.tags} />
        </li>
      ))}
    </ul>
  );
}
