import "server-only";
import { cache } from "react";
import type { PostKind } from "@/features/posts/schemas";
import { createClient } from "@/lib/supabase/server";

export type Category = { id: number; name: string };

export type Post = {
  id: number;
  kind: PostKind;
  title: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
  category: Category;
  author: { id: string; fullName: string; jobTitle: string | null };
  tags: string[];
};

/** Categorías en las que se puede publicar, en el orden en que se muestran. */
export async function listCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .eq("is_active", true)
    .order("position")
    .order("name");
  if (error) throw new Error("No se pudieron leer las categorías", { cause: error });
  return data;
}

/** Una publicación, o null si no existe o quien pregunta no puede verla. */
export const getPost = cache(async (id: number): Promise<Post | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select(
      `id, kind, title, body, created_at, edited_at,
      category:categories!posts_category_id_fkey (id, name),
      author:profiles!posts_author_id_fkey (id, full_name, job_title),
      tags (name)`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("No se pudo leer la publicación", { cause: error });
  if (!data) return null;

  return {
    id: data.id,
    kind: data.kind,
    title: data.title,
    body: data.body,
    createdAt: data.created_at,
    editedAt: data.edited_at,
    category: data.category,
    author: {
      id: data.author.id,
      fullName: data.author.full_name,
      jobTitle: data.author.job_title,
    },
    tags: data.tags
      .map(({ name }) => name)
      .sort((a, b) => a.localeCompare(b, "es")),
  };
});
