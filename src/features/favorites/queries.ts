import "server-only";
import {
  ATTACHMENT_COLUMNS,
  toAttachments,
  type Attachment,
} from "@/features/attachments/files";
import type { FavoriteTarget } from "@/features/favorites/actions";
import { groupByTheme, type Theme } from "@/features/favorites/themes";
import { postPath } from "@/features/posts/paths";
import type { PostSummary } from "@/features/posts/queries";
import { messageElementId } from "@/features/replies/message-id";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 20;
// Supabase no devuelve más de 1.000 filas por consulta.
const BATCH_SIZE = 1000;

type Person = { fullName: string; username: string; avatarPath: string | null };

/** Algo guardado, con lo que más sirve de él. */
export type Favorite = {
  id: number;
  target: FavoriteTarget;
  title: string;
  path: string;
  author: Person;
  /** La respuesta o, en una pregunta solucionada, su solución. Null si se eliminó. */
  body: string | null;
  attachments: Attachment[];
  isSolution: boolean;
  /** En qué va; null si lo que se muestra es una respuesta. */
  post: Pick<PostSummary, "status" | "createdAt"> | null;
};

export type FavoritesPage = {
  /** Todos los temas con algo guardado, y en qué página empieza cada uno. */
  index: { theme: Theme; count: number; page: number }[];
  /** Lo de esta página. */
  sections: { theme: Theme; favorites: Favorite[] }[];
  hasNext: boolean;
};

/** Qué tiene guardado quien consulta esa publicación. */
export async function getSavedInPost(postId: number) {
  const supabase = await createClient();
  const [post, replies] = await Promise.all([
    supabase.from("favorites").select("id").eq("post_id", postId).maybeSingle(),
    supabase
      .from("favorites")
      .select("reply_id, replies!inner (post_id)")
      .eq("replies.post_id", postId),
  ]);
  const error = post.error ?? replies.error;
  if (error) throw new Error("No se pudieron leer los favoritos", { cause: error });

  return {
    isPostSaved: post.data !== null,
    replyIds: new Set((replies.data ?? []).map(({ reply_id }) => reply_id)),
  };
}

/** Una página de los favoritos propios, por tema y del último guardado al primero. */
export async function listFavorites(page: number): Promise<FavoritesPage> {
  const groups = groupByTheme(await listSaved());
  const ids = groups.flatMap(({ ids }) => ids);
  const start = (page - 1) * PAGE_SIZE;
  const favorites = await readFavorites(ids.slice(start, start + PAGE_SIZE));

  return {
    index: groups.map(({ theme, ids: own }) => ({
      theme,
      count: own.length,
      page: Math.floor(ids.indexOf(own[0]) / PAGE_SIZE) + 1,
    })),
    sections: groups
      .map(({ theme, ids: own }) => ({
        theme,
        favorites: own.flatMap((id) => favorites.get(id) ?? []),
      }))
      .filter((section) => section.favorites.length > 0),
    hasNext: ids.length > start + PAGE_SIZE,
  };
}

const THEME_COLUMNS =
  "category:categories!posts_category_id_fkey (id, name, position)" as const;

/** Solo de qué tema es cada uno, del último guardado al primero. */
async function listSaved(): Promise<{ id: number; theme: Theme }[]> {
  const supabase = await createClient();
  const saved: { id: number; theme: Theme }[] = [];
  for (let lastId: number | null = null; ; ) {
    let query = supabase
      .from("favorites")
      .select(
        `id, post:posts (${THEME_COLUMNS}),
        reply:replies (post:posts!replies_post_id_fkey (${THEME_COLUMNS}))`,
      )
      .order("id", { ascending: false })
      .limit(BATCH_SIZE);
    if (lastId) query = query.lt("id", lastId);
    const { data, error } = await query;
    if (error) {
      throw new Error("No se pudieron leer los favoritos", { cause: error });
    }
    for (const { id, post, reply } of data) {
      const source = post ?? reply?.post;
      if (source) saved.push({ id, theme: source.category });
    }
    if (data.length < BATCH_SIZE) return saved;
    lastId = data[data.length - 1].id;
  }
}

const AUTHOR_COLUMNS = "full_name, username, avatar_path" as const;
const REPLY_COLUMNS = `id, body,
  author:profiles!replies_author_id_fkey (${AUTHOR_COLUMNS}),
  ${ATTACHMENT_COLUMNS}` as const;

/** El contenido de esos favoritos, por id. */
async function readFavorites(ids: number[]): Promise<Map<number, Favorite>> {
  if (ids.length === 0) return new Map();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("favorites")
    .select(
      `id,
      post:posts (
        id, title, body, status, created_at,
        author:profiles!posts_author_id_fkey (${AUTHOR_COLUMNS}),
        ${ATTACHMENT_COLUMNS},
        solution:replies!posts_solution_fkey (${REPLY_COLUMNS})
      ),
      reply:replies (
        ${REPLY_COLUMNS},
        post:posts!replies_post_id_fkey (id, title, solution_id)
      )`,
    )
    .in("id", ids);
  if (error) {
    throw new Error("No se pudieron leer los favoritos", { cause: error });
  }

  const favorites = new Map<number, Favorite>();
  for (const { id, post, reply } of data) {
    if (post) {
      const shown = post.solution ?? post;
      favorites.set(id, {
        id,
        target: { post_id: post.id },
        title: post.title,
        path: postPath(post.id),
        ...toContent(shown),
        isSolution: post.solution !== null,
        post: post.solution
          ? null
          : { status: post.status, createdAt: post.created_at },
      });
    } else if (reply) {
      favorites.set(id, {
        id,
        target: { reply_id: reply.id },
        title: reply.post.title,
        path: `${postPath(reply.post.id)}#${messageElementId(reply.id)}`,
        ...toContent(reply),
        isSolution: reply.post.solution_id === reply.id,
        post: null,
      });
    }
  }
  return favorites;
}

function toContent(row: {
  body: string | null;
  author: { full_name: string; username: string; avatar_path: string | null };
  attachments: Parameters<typeof toAttachments>[0];
}) {
  return {
    body: row.body,
    author: {
      fullName: row.author.full_name,
      username: row.author.username,
      avatarPath: row.author.avatar_path,
    },
    attachments: toAttachments(row.attachments),
  };
}
