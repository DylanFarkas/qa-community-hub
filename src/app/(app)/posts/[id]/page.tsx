import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireActiveUser } from "@/features/auth/session";
import { getSavedInPost } from "@/features/favorites/queries";
import { getMentionPath } from "@/features/members/queries";
import { PostArticle } from "@/features/posts/components/post-article";
import { PostSheetSkeleton } from "@/features/posts/components/post-sheet";
import { parsePostId } from "@/features/posts/paths";
import { getPost, listRelatedPosts } from "@/features/posts/queries";
import { Thread } from "@/features/replies/components/thread";
import { listReplies } from "@/features/replies/queries";
import { listParticipants } from "@/features/replies/thread";

type Props = PageProps<"/posts/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parsePostId((await params).id);
  const post = id && (await getPost(id));
  return { title: post ? post.title : "Publicación no encontrada" };
}

export default function PostPage({ params }: Props) {
  return (
    <Suspense fallback={<PostSheetSkeleton />}>
      <PostDetail params={params} />
    </Suspense>
  );
}

async function PostDetail({ params }: Pick<Props, "params">) {
  const user = await requireActiveUser();
  const id = parsePostId((await params).id);
  if (!id) notFound();
  // Se adelanta: la lista sale después, pero no depende de lo demás.
  listRelatedPosts(id).catch(() => {});
  const [post, replies, saved, mentionPath] = await Promise.all([
    getPost(id),
    listReplies(id),
    getSavedInPost(id),
    getMentionPath(),
  ]);
  if (!post) notFound();

  const now = new Date();
  const isAdmin = user.role === "admin";
  return (
    <PostArticle
      post={post}
      participants={listParticipants(post.author, replies)}
      isAuthor={post.author.id === user.id}
      isAdmin={isAdmin}
      isSaved={saved.isPostSaved}
      hasReplies={replies.some(({ body }) => body !== null)}
      now={now}
      mentionPath={mentionPath}
    >
      <Thread
        post={post}
        replies={replies}
        savedReplyIds={saved.replyIds}
        userId={user.id}
        isAdmin={isAdmin}
        now={now}
        mentionPath={mentionPath}
      />
    </PostArticle>
  );
}
