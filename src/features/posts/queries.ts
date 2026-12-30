import "server-only";
import { cache } from "react";
import {
  ATTACHMENT_COLUMNS,
  toAttachments,
  type Attachment,
} from "@/features/attachments/files";
import { formatCursor, type PostCursor } from "@/features/posts/cursor";
import { getMember } from "@/features/members/queries";
import { dateRange, type PostFilters } from "@/features/posts/filters";
import type { QuestionStatus } from "@/features/posts/labels";
import type { PostOrder } from "@/features/posts/order";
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
  author: {
    id: string;
    fullName: string;
    username: string;
    jobTitle: string | null;
    avatarPath: string | null;
  };
  tags: string[];
};

export type Post = PostSummary & {
  body: string;
  attachments: Attachment[];
  /** Respuesta aceptada como solución. */
  solutionId: number | null;
  /** La pregunta original, si esta es una duplicada. */
  original: { id: number; title: string } | null;
};

const PAGE_SIZE = 20;

export const SUMMARY_COLUMNS = `id, kind, status, title, created_at, edited_at,
  category:categories!posts_category_id_fkey (id, name),
  author:profiles!posts_author_id_fkey (id, full_name, username, job_title, avatar_path),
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

/** Todas, porque lo publicado conserva las que se desactivaron después. */
export async function listCategoriesToFilter(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .order("is_active", { ascending: false })
    .order("position")
    .order("name");
  if (error) throw new Error("No se pudieron leer las categorías", { cause: error });
  return data;
}

export type PostPage = { posts: PostSummary[]; nextCursor: string | null };

type ListOptions = Partial<PostFilters> & {
  cursor: PostCursor | null;
  order?: PostOrder;
  authorId?: string;
};

/** Una página de publicaciones; sin filtros, las de todo el equipo. */
export async function listPosts({
  cursor,
  order = "newest",
  authorId,
  q,
  kind,
  status,
  category,
  author,
  from = null,
  to = null,
}: ListOptions): Promise<PostPage> {
  if (author) {
    const member = await getMember(author);
    if (!member) return { posts: [], nextCursor: null };
    authorId = member.id;
  }

  const ascending = order === "oldest";
  const supabase = await createClient();
  const all = supabase.from("posts").select(SUMMARY_COLUMNS);
  // La búsqueda devuelve filas de posts: admite los mismos filtros.
  const source = q
    ? (supabase
        .rpc("search_posts", { query: q })
        .select(SUMMARY_COLUMNS) as unknown as typeof all)
    : all;
  let query = source
    .order("created_at", { ascending })
    .order("id", { ascending })
    // Una de más, para saber si hay otra página.
    .limit(PAGE_SIZE + 1);
  if (kind) query = query.eq("kind", kind);
  if (status) query = query.eq("status", status);
  if (category) query = query.eq("category_id", category);
  if (authorId) query = query.eq("author_id", authorId);
  const { since, until } = dateRange({ from, to });
  if (since) query = query.gte("created_at", since);
  if (until) query = query.lt("created_at", until);
  if (cursor) {
    // Dos publicaciones pueden tener la misma fecha: desempata el id.
    const { createdAt, id } = cursor;
    query = ascending
      ? query
          .gte("created_at", createdAt)
          .or(`created_at.gt.${createdAt},id.gt.${id}`)
      : query
          .lte("created_at", createdAt)
          .or(`created_at.lt.${createdAt},id.lt.${id}`);
  }
  const { data, error } = await query;
  if (error) {
    throw new Error("No se pudieron leer las publicaciones", { cause: error });
  }

  const posts = data.slice(0, PAGE_SIZE).map(toSummary);
  const last = posts.at(-1);
  return {
    posts,
    nextCursor: last && data.length > PAGE_SIZE ? formatCursor(last) : null,
  };
}

export type PendingQuestions = {
  count: number;
  /** La que más tiempo lleva sin respuesta, o null si no hay. */
  oldest: { id: number; title: string; createdAt: string } | null;
};

/** Cuántas preguntas esperan respuesta y cuál espera desde hace más. */
export const getPendingQuestions = cache(
  async (): Promise<PendingQuestions> => {
    const supabase = await createClient();
    const { data, count, error } = await supabase
      .from("posts")
      .select("id, title, created_at", { count: "exact" })
      .eq("status", "pending")
      .order("created_at")
      .order("id")
      .limit(1);
    if (error) {
      throw new Error("No se pudieron contar las pendientes", { cause: error });
    }
    const [oldest] = data;
    return {
      count: count ?? 0,
      oldest: oldest
        ? { id: oldest.id, title: oldest.title, createdAt: oldest.created_at }
        : null,
    };
  },
);

/** Hasta cinco que comparten etiquetas o categoría, de más a menos afines. */
export async function listRelatedPosts(postId: number): Promise<PostSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("related_posts", { post_id: postId })
    .select(SUMMARY_COLUMNS);
  if (error) {
    throw new Error("No se pudieron leer las relacionadas", { cause: error });
  }
  return data.map(toSummary);
}

/** Una publicación, o null si no existe o quien pregunta no puede verla. */
export const getPost = cache(async (id: number): Promise<Post | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select(`${SUMMARY_COLUMNS}, body, solution_id, original:duplicate_of (id, title), ${ATTACHMENT_COLUMNS}`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("No se pudo leer la publicación", { cause: error });

  return (
    data && {
      ...toSummary(data),
      body: data.body,
      attachments: toAttachments(data.attachments),
      solutionId: data.solution_id,
      original: data.original,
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
  author: {
    id: string;
    full_name: string;
    username: string;
    job_title: string | null;
    avatar_path: string | null;
  };
  tags: { name: string }[];
};

export function toSummary(row: SummaryRow): PostSummary {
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
      username: row.author.username,
      jobTitle: row.author.job_title,
      avatarPath: row.author.avatar_path,
    },
    tags: row.tags
      .map(({ name }) => name)
      .sort((a, b) => a.localeCompare(b, "es")),
  };
}
