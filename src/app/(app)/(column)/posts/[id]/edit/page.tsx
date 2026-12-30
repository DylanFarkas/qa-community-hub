import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireActiveUser } from "@/features/auth/session";
import { EditPostForm } from "@/features/posts/components/post-form";
import { parsePostId } from "@/features/posts/paths";
import { getPost, listCategories } from "@/features/posts/queries";

type Props = PageProps<"/posts/[id]/edit">;

export const metadata: Metadata = { title: "Editar publicación" };

export default function EditPostPage({ params }: Props) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">
        Editar publicación
      </h1>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
      >
        <EditPost params={params} />
      </Suspense>
    </div>
  );
}

async function EditPost({ params }: Pick<Props, "params">) {
  const user = await requireActiveUser();
  const id = parsePostId((await params).id);
  const [post, categories] = await Promise.all([
    id && getPost(id),
    listCategories(),
  ]);
  if (!post || post.author.id !== user.id) notFound();

  // Puede conservar su categoría aunque ya no se ofrezca para publicar.
  const isOffered = categories.some(({ id }) => id === post.category.id);
  return (
    <EditPostForm
      post={post}
      categories={isOffered ? categories : [...categories, post.category]}
    />
  );
}
