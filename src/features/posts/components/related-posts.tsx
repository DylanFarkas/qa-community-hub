import Link from "next/link";
import { PostClassification } from "@/features/posts/components/post-meta";
import { postPath } from "@/features/posts/paths";
import { listRelatedPosts } from "@/features/posts/queries";

export async function RelatedPosts({ postId }: { postId: number }) {
  const posts = await listRelatedPosts(postId);
  if (posts.length === 0) return null;

  return (
    <section
      aria-labelledby="related-title"
      className="mt-8 flex flex-col gap-4 border-t pt-6"
    >
      <h2 id="related-title" className="text-lg font-semibold">
        Publicaciones relacionadas
      </h2>
      <ul aria-labelledby="related-title" className="flex flex-col gap-4">
        {posts.map((post) => (
          <li key={post.id} className="flex flex-col gap-1">
            <Link
              href={postPath(post.id)}
              className="font-medium break-words hover:text-primary"
            >
              {post.title}
            </Link>
            <PostClassification post={post} />
          </li>
        ))}
      </ul>
    </section>
  );
}
