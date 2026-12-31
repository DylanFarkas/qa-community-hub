import type { Metadata } from "next";
import { Suspense } from "react";
import { requireActiveUser } from "@/features/auth/session";
import { getComposerPeople } from "@/features/members/queries";
import { ComposerSkeleton } from "@/features/posts/components/composer-layout";
import { CreatePostForm } from "@/features/posts/components/post-form";
import { listCategories } from "@/features/posts/queries";

export const metadata: Metadata = { title: "Nueva publicación" };

export default function NewPostPage() {
  return (
    <Suspense fallback={<ComposerSkeleton />}>
      <NewPost />
    </Suspense>
  );
}

async function NewPost() {
  const user = await requireActiveUser();
  const [categories, people] = await Promise.all([
    listCategories(),
    getComposerPeople(user.username),
  ]);
  return <CreatePostForm categories={categories} {...people} />;
}
