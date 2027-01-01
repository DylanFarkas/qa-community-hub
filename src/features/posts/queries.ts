import "server-only";
import { cache } from "react";
import {
  ATTACHMENT_COLUMNS,
  toAttachments,
  type Attachment,
} from "@/features/attachments/files";
import { formatCursor, type PostCursor } from "@/features/posts/cursor";
import {
  chooseAnswer,
  chooseFile,
  type FeedAnswer,
  type FeedPost,
} from "@/features/posts/feed";
import { getMember } from "@/features/members/queries";
import { dateRange, type PostFilters } from "@/features/posts/filters";
import type { QuestionStatus } from "@/features/posts/labels";
import type { PostOrder } from "@/features/posts/order";
import type { PostKind } from "@/features/posts/schemas";
import { mostUsed } from "@/features/posts/tags";
import { markdownExcerpt } from "@/lib/markdown-excerpt";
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

const SUMMARY_COLUMNS = `id, kind, status, title, created_at, edited_at,
  category:categories!posts_category_id_fkey (id, name),
  author:profiles!posts_author_id_fkey (id, full_name, username, job_title, avatar_path),
  tags (name)` as const;

// Los favoritos que se leen son siempre los propios.
const FEED_COLUMNS = `${SUMMARY_COLUMNS}, body, solution_id, ${ATTACHMENT_COLUMNS},
  favorites (id),
  replies!replies_post_id_fkey (id, author_id, parent_id, deleted_at)` as const;

// Un enlace aparte: filtrar "tags" escondería las demás etiquetas.
const FEED_BY_TAG_COLUMNS =
  `${FEED_COLUMNS}, topic:tags!inner (slug)` as const;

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

export type PostPage = { posts: FeedPost[]; nextCursor: string | null };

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
  tag,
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
  const all = supabase.from("posts").select(FEED_COLUMNS);
  // La búsqueda devuelve filas de posts: admite los mismos filtros.
  const source = q
    ? (supabase
        .rpc("search_posts", { query: q })
        .select(FEED_COLUMNS) as unknown as typeof all)
    : tag
      ? (supabase
          .from("posts")
          .select(FEED_BY_TAG_COLUMNS)
          .eq("topic.slug", tag) as unknown as typeof all)
      : all;
  let query = source
    .order("id", { referencedTable: "replies" })
    .order("created_at", { ascending })
    .order("id", { ascending })
    // Una de más, para saber si hay otra página.
    .limit(PAGE_SIZE + 1);
  if (kind) query = query.eq("kind", kind);
  if (status) query = query.eq("status", status);
  if (category) query = query.eq("category_id", category);
  // En una búsqueda, la API no admite filtrar por la etiqueta.
  if (q && tag) query = query.in("id", await listPostIdsByTag(tag));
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

  const rows = data.slice(0, PAGE_SIZE).map((row) => {
    const summary = toSummary(row);
    // Los comentarios y lo eliminado no cuentan. Se descartan aquí porque, en
    // una búsqueda, la API aplicaría ese filtro a las publicaciones y fallaría.
    const answers = row.replies
      .filter(({ parent_id, deleted_at }) => !parent_id && !deleted_at)
      .map(({ id, author_id }) => ({ id, authorId: author_id }));
    const solutionId = row.solution_id;
    return {
      row,
      summary,
      answerId: chooseAnswer({ ...summary, solutionId, answers }),
      answerCount: answers.length,
    };
  });
  const answers = await listFeedAnswers(
    rows.flatMap(({ answerId }) => answerId ?? []),
  );
  const posts = rows.map(({ row, summary, answerId, answerCount }): FeedPost => {
    const answer = answerId === null ? undefined : answers.get(answerId);
    return {
      ...summary,
      excerpt: markdownExcerpt(row.body),
      file: chooseFile(toAttachments(row.attachments)),
      isSaved: row.favorites.length > 0,
      answer: answer
        ? { ...answer, isSolution: answer.id === row.solution_id }
        : null,
      answerCount,
    };
  });
  const last = posts.at(-1);
  return {
    posts,
    nextCursor: last && data.length > PAGE_SIZE ? formatCursor(last) : null,
  };
}

// Los ids van en la dirección de la consulta, que tiene un largo máximo.
const MAX_TAGGED = 500;

/** Lo último que se publicó con esa etiqueta. */
async function listPostIdsByTag(slug: string): Promise<number[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select("id, topic:tags!inner (slug)")
    .eq("topic.slug", slug)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(MAX_TAGGED);
  if (error) throw new Error("No se pudo leer la etiqueta", { cause: error });
  return data.map(({ id }) => id);
}

/** El texto de esas respuestas, por id. */
async function listFeedAnswers(
  ids: number[],
): Promise<Map<number, Omit<FeedAnswer, "isSolution">>> {
  if (ids.length === 0) return new Map();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("replies")
    .select(
      `id, body, created_at,
      author:profiles!replies_author_id_fkey (full_name, username, avatar_path)`,
    )
    .in("id", ids);
  if (error) {
    throw new Error("No se pudieron leer las respuestas", { cause: error });
  }

  return new Map(
    data.flatMap(({ id, body, created_at, author }) => {
      // Se eliminó mientras se armaba la página.
      if (body === null) return [];
      const { text, code } = markdownExcerpt(body);
      return [
        [
          id,
          {
            id,
            text: text || (code ?? ""),
            createdAt: created_at,
            author: {
              fullName: author.full_name,
              username: author.username,
              avatarPath: author.avatar_path,
            },
          },
        ],
      ];
    }),
  );
}

export type PendingQuestions = {
  count: number;
  /** Las tres que más tiempo llevan sin respuesta, desde la más antigua. */
  oldest: { id: number; title: string; createdAt: string; authorId: string }[];
};

/** Cuántas preguntas esperan respuesta y cuáles esperan desde hace más. */
export const getPendingQuestions = cache(
  async (): Promise<PendingQuestions> => {
    const supabase = await createClient();
    const { data, count, error } = await supabase
      .from("posts")
      .select("id, title, created_at, author_id", { count: "exact" })
      .eq("status", "pending")
      .order("created_at")
      .order("id")
      .limit(3);
    if (error) {
      throw new Error("No se pudieron contar las pendientes", { cause: error });
    }
    return {
      count: count ?? 0,
      oldest: data.map(({ id, title, created_at, author_id }) => ({
        id,
        title,
        createdAt: created_at,
        authorId: author_id,
      })),
    };
  },
);

export type Topic = { slug: string; name: string };

const MAX_TOPICS = 7;
// De cuántas publicaciones salen: lo de hoy, no lo de siempre.
const TOPIC_SAMPLE = 100;

/** Las etiquetas más usadas en lo último que se publicó. */
export async function listTopics(): Promise<Topic[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select("tags (slug, name)")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(TOPIC_SAMPLE);
  if (error) throw new Error("No se pudieron leer los temas", { cause: error });
  return mostUsed(data.flatMap(({ tags }) => tags)).slice(0, MAX_TOPICS);
}

/** El nombre de una etiqueta, o null si no existe. */
export async function getTagName(slug: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tags")
    .select("name")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error("No se pudo leer la etiqueta", { cause: error });
  return data?.name ?? null;
}

/** Hasta cinco que comparten etiquetas o categoría, de más a menos afines. */
export const listRelatedPosts = cache(
  async (postId: number): Promise<PostSummary[]> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .rpc("related_posts", { post_id: postId })
      .select(SUMMARY_COLUMNS);
    if (error) {
      throw new Error("No se pudieron leer las relacionadas", { cause: error });
    }
    return data.map(toSummary);
  },
);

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
      username: row.author.username,
      jobTitle: row.author.job_title,
      avatarPath: row.author.avatar_path,
    },
    tags: row.tags
      .map(({ name }) => name)
      .sort((a, b) => a.localeCompare(b, "es")),
  };
}
