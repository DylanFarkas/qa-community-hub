import type { Metadata } from "next";
import { Suspense } from "react";
import { requireActiveUser } from "@/features/auth/session";
import { CreatePostForm } from "@/features/posts/components/post-form";
import { listCategories } from "@/features/posts/queries";

export const metadata: Metadata = { title: "Nueva publicación" };

export default function NewPostPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">
        Nueva publicación
      </h1>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
      >
        <NewPost />
      </Suspense>
    </div>
  );
}

async function NewPost() {
  await requireActiveUser();
  return <CreatePostForm categories={await listCategories()} />;
}
