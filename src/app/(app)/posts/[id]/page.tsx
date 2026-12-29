import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireActiveUser } from "@/features/auth/session";
import { getSavedInPost } from "@/features/favorites/queries";
import { getMentionPath } from "@/features/members/queries";
import { PostArticle } from "@/features/posts/components/post-article";
import { RelatedPosts } from "@/features/posts/components/related-posts";
import { parsePostId } from "@/features/posts/paths";
import { getPost } from "@/features/posts/queries";
import { Thread } from "@/features/replies/components/thread";
import { listReplies } from "@/features/replies/queries";

type Props = PageProps<"/posts/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parsePostId((await params).id);
  const post = id && (await getPost(id));
  return { title: post ? post.title : "Publicación no encontrada" };
}

export default function PostPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
      >
        <PostDetail params={params} />
      </Suspense>
    </div>
  );
}

async function PostDetail({ params }: Pick<Props, "params">) {
  const user = await requireActiveUser();
  const id = parsePostId((await params).id);
  if (!id) notFound();
  const [post, replies, saved, mentionPath] = await Promise.all([
    getPost(id),
    listReplies(id),
    getSavedInPost(id),
    getMentionPath(),
  ]);
  if (!post) notFound();

  return (
    <>
      <PostArticle
        post={post}
        isAuthor={post.author.id === user.id}
        canModerate={user.role === "admin" && post.author.id !== user.id}
        isSaved={saved.isPostSaved}
        now={new Date()}
        mentionPath={mentionPath}
        hasReplies={replies.some(({ body }) => body !== null)}
      />
      <Thread
        post={post}
        replies={replies}
        savedReplyIds={saved.replyIds}
        userId={user.id}
        isAdmin={user.role === "admin"}
        mentionPath={mentionPath}
      />
      <Suspense>
        <RelatedPosts postId={post.id} />
      </Suspense>
    </>
  );
}
