import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireActiveUser } from "@/features/auth/session";
import { PostArticle } from "@/features/posts/components/post-article";
import { parsePostId } from "@/features/posts/paths";
import { getPost } from "@/features/posts/queries";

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
  const post = id && (await getPost(id));
  if (!post) notFound();

  return <PostArticle post={post} isAuthor={post.author.id === user.id} />;
}
