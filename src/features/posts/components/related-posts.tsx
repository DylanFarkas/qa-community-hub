import Link from "next/link";
import { PostStatus } from "@/features/posts/components/post-meta";
import { postPath } from "@/features/posts/paths";
import { listRelatedPosts } from "@/features/posts/queries";

/** Las que comparten etiquetas o categoría; nada si no hay ninguna. */
export async function RelatedPosts({
  postId,
  now,
  className,
}: {
  postId: number;
  now: Date;
  className?: string;
}) {
  const posts = await listRelatedPosts(postId);
  if (posts.length === 0) return null;

  return (
    <section className={className}>
      <h2 className="text-lg/6 font-semibold @4xl:text-[0.8125rem]/5 @4xl:font-medium">
        Relacionadas
      </h2>
      <ul
        aria-label="Publicaciones relacionadas"
        className="-mx-2.5 mt-1 flex flex-col"
      >
        {posts.map((post) => (
          <li
            key={post.id}
            className="relative flex flex-col gap-0.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted"
          >
            {/* El enlace ocupa toda la fila. */}
            <Link
              href={postPath(post.id)}
              className="text-sm/5 wrap-anywhere outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            >
              {post.title}
            </Link>
            <PostStatus post={post} now={now} />
          </li>
        ))}
      </ul>
    </section>
  );
}
