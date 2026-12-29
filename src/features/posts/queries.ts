import "server-only";
import { cache } from "react";
import { formatCursor, type PostCursor } from "@/features/posts/cursor";
import type { QuestionStatus } from "@/features/posts/labels";
import type { PostKind } from "@/features/posts/schemas";
import { createClient } from "@/lib/supabase/server";

export type Category = { id: number; name: string };

export type PostSummary = {
  id: number;
  kind: PostKind;
  /** Null en los aportes. */
  status: QuestionStatus | null;
  title: string;
  createdAt: string;
  editedAt: string | null;
  category: Category;
  author: { id: string; fullName: string; jobTitle: string | null };
  tags: string[];
};

export type Post = PostSummary & {
  body: string;
  /** Respuesta aceptada como solución. */
  solutionId: number | null;
};

const PAGE_SIZE = 20;

const SUMMARY_COLUMNS = `id, kind, status, title, created_at, edited_at,
  category:categories!posts_category_id_fkey (id, name),
  author:profiles!posts_author_id_fkey (id, full_name, job_title),
  tags (name)` as const;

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

/** Una página del muro, de la publicación más reciente a la más antigua. */
export async function listPosts(
  before: PostCursor | null,
): Promise<{ posts: PostSummary[]; nextCursor: string | null }> {
  const supabase = await createClient();
  let query = supabase
    .from("posts")
    .select(SUMMARY_COLUMNS)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    // Una de más, para saber si hay otra página.
    .limit(PAGE_SIZE + 1);
  if (before) {
    // Dos publicaciones pueden tener la misma fecha: desempata el id.
    query = query
      .lte("created_at", before.createdAt)
      .or(`created_at.lt.${before.createdAt},id.lt.${before.id}`);
  }
  const { data, error } = await query;
  if (error) throw new Error("No se pudo leer el muro", { cause: error });

  const posts = data.slice(0, PAGE_SIZE).map(toSummary);
  const last = posts.at(-1);
  return {
    posts,
    nextCursor: last && data.length > PAGE_SIZE ? formatCursor(last) : null,
  };
}

/** Una publicación, o null si no existe o quien pregunta no puede verla. */
export const getPost = cache(async (id: number): Promise<Post | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select(`${SUMMARY_COLUMNS}, body, solution_id`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("No se pudo leer la publicación", { cause: error });

  return (
    data && {
      ...toSummary(data),
      body: data.body,
      solutionId: data.solution_id,
    }
  );
});

type SummaryRow = {
  id: number;
  kind: PostKind;
  status: QuestionStatus | null;
  title: string;
  created_at: string;
  edited_at: string | null;
  category: Category;
  author: { id: string; full_name: string; job_title: string | null };
  tags: { name: string }[];
};

function toSummary(row: SummaryRow): PostSummary {
  return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    title: row.title,
    createdAt: row.created_at,
    editedAt: row.edited_at,
    category: row.category,
    author: {
      id: row.author.id,
      fullName: row.author.full_name,
      jobTitle: row.author.job_title,
    },
    tags: row.tags
      .map(({ name }) => name)
      .sort((a, b) => a.localeCompare(b, "es")),
  };
}
