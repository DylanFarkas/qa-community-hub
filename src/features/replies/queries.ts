import "server-only";
import {
  ATTACHMENT_COLUMNS,
  toAttachments,
} from "@/features/attachments/files";
import { formatCursor, type PostCursor } from "@/features/posts/cursor";
import { postPath } from "@/features/posts/paths";
import { messageElementId } from "@/features/replies/message-id";
import type { Reply } from "@/features/replies/thread";
import { markdownExcerpt } from "@/lib/markdown-excerpt";
import { createClient } from "@/lib/supabase/server";

// Supabase no devuelve más de 1.000 filas por consulta.
const BATCH_SIZE = 1000;
const PAGE_SIZE = 20;

/** Todos los mensajes de una publicación, del más antiguo al más reciente. */
export async function listReplies(postId: number): Promise<Reply[]> {
  const supabase = await createClient();
  const replies: Reply[] = [];

  for (let lastId = 0; ; ) {
    const { data, error } = await supabase
      .from("replies")
      .select(
        `id, parent_id, body, created_at, edited_at, is_moderated,
        author:profiles!replies_author_id_fkey (id, full_name, username, avatar_path),
        ${ATTACHMENT_COLUMNS}`,
      )
      .eq("post_id", postId)
      .gt("id", lastId)
      .order("id")
      .limit(BATCH_SIZE);
    if (error) throw new Error("No se pudo leer el hilo", { cause: error });

    for (const row of data) {
      replies.push({
        id: row.id,
        parentId: row.parent_id,
        author: {
          id: row.author.id,
          fullName: row.author.full_name,
          username: row.author.username,
          avatarPath: row.author.avatar_path,
        },
        body: row.body,
        isModerated: row.is_moderated,
        attachments: toAttachments(row.attachments),
        createdAt: row.created_at,
        editedAt: row.edited_at,
      });
    }
    if (data.length < BATCH_SIZE) return replies;
    lastId = data[data.length - 1].id;
  }
}

export type AuthoredReply = {
  id: number;
  /** Lleva al mensaje dentro de su publicación. */
  path: string;
  postTitle: string;
  category: string;
  text: string;
  createdAt: string;
  isSolution: boolean;
};

/** Una página de las respuestas de una persona, de la más reciente a la más antigua. */
export async function listRepliesBy(
  authorId: string,
  cursor: PostCursor | null,
): Promise<{ replies: AuthoredReply[]; nextCursor: string | null }> {
  const supabase = await createClient();
  let query = supabase
    .from("replies")
    .select(
      `id, body, created_at,
      post:posts!replies_post_id_fkey (
        id, title, solution_id,
        category:categories!posts_category_id_fkey (name)
      )`,
    )
    .eq("author_id", authorId)
    .is("parent_id", null)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    // Una de más, para saber si hay otra página.
    .limit(PAGE_SIZE + 1);
  if (cursor) {
    // Dos respuestas pueden tener la misma fecha: desempata el id.
    query = query
      .lte("created_at", cursor.createdAt)
      .or(`created_at.lt.${cursor.createdAt},id.lt.${cursor.id}`);
  }
  const { data, error } = await query;
  if (error) {
    throw new Error("No se pudieron leer las respuestas", { cause: error });
  }

  const replies = data
    .slice(0, PAGE_SIZE)
    .map(({ id, body, created_at, post }): AuthoredReply => {
      const { text, code } = markdownExcerpt(body ?? "");
      return {
        id,
        path: `${postPath(post.id)}#${messageElementId(id)}`,
        postTitle: post.title,
        category: post.category.name,
        text: text || (code ?? ""),
        createdAt: created_at,
        isSolution: post.solution_id === id,
      };
    });
  const last = replies.at(-1);
  return {
    replies,
    nextCursor: last && data.length > PAGE_SIZE ? formatCursor(last) : null,
  };
}
