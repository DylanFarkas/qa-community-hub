import "server-only";
import {
  ATTACHMENT_COLUMNS,
  toAttachments,
} from "@/features/attachments/files";
import type { Reply } from "@/features/replies/thread";
import { createClient } from "@/lib/supabase/server";

// Supabase no devuelve más de 1.000 filas por consulta.
const BATCH_SIZE = 1000;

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
