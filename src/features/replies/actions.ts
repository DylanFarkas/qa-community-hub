"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import {
  fileReferencesSchema,
  type FileReference,
} from "@/features/attachments/files";
import { replySchema, type ReplyValues } from "@/features/replies/schemas";
import {
  invalidInput,
  NO_ACCESS_MESSAGE,
  type ActionFailure,
  type ActionResult,
} from "@/lib/action-result";
import { removeUnusedFiles } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { z } from "@/lib/zod";

// La base de datos comprueba que la cuenta esté activa, que el mensaje sea de
// quien lo cambia y que el hilo sea coherente; aquí solo se traduce el error.
const MESSAGES: Record<string, string> = {
  "42501": NO_ACCESS_MESSAGE,
  P0002: "Ese mensaje o la publicación ya no existe. Recarga la página.",
  "22023": "Un archivo ya no está disponible. Quítalo y vuelve a elegirlo.",
  "23505": "Un archivo ya se usó en otro mensaje. Quítalo y vuelve a elegirlo.",
  "23514": "El mensaje no es válido. Revísalo.",
};

function databaseFailure(error: { code: string }): ActionFailure {
  return { ok: false, message: MESSAGES[error.code] };
}

const idSchema = z.int().positive();
const targetSchema = z.object({
  postId: idSchema,
  parentId: idSchema.nullable(),
});

/** Sin `parentId` es una respuesta; con él, un comentario a ese mensaje. */
export async function createReply(
  target: { postId: number; parentId: number | null },
  values: ReplyValues,
  files: FileReference[],
): Promise<ActionResult<{ id: number }>> {
  const to = targetSchema.safeParse(target);
  if (!to.success) return invalidInput(to.error);
  const input = replySchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);
  const attached = fileReferencesSchema.safeParse(files);
  if (!attached.success) return invalidInput(attached.error);

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("create_reply", {
    post_id: to.data.postId,
    parent_id: to.data.parentId ?? undefined,
    body: input.data.body,
    files: attached.data,
  });
  if (error) return databaseFailure(error);

  refresh();
  return { ok: true, data: { id } };
}

export async function updateReply(
  replyId: number,
  values: ReplyValues,
  /** Los que deben quedar: los que falten se quitan. */
  files: FileReference[],
): Promise<ActionResult> {
  const id = idSchema.safeParse(replyId);
  if (!id.success) return invalidInput(id.error);
  const input = replySchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);
  const attached = fileReferencesSchema.safeParse(files);
  if (!attached.success) return invalidInput(attached.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_reply", {
    reply_id: id.data,
    body: input.data.body,
    files: attached.data,
  });
  if (error) return databaseFailure(error);

  after(removeUnusedFiles);
  refresh();
  return { ok: true, data: undefined };
}

export async function deleteReply(replyId: number): Promise<ActionResult> {
  const id = idSchema.safeParse(replyId);
  if (!id.success) return invalidInput(id.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_reply", { reply_id: id.data });
  if (error) return databaseFailure(error);

  after(removeUnusedFiles);
  refresh();
  return { ok: true, data: undefined };
}

const solutionSchema = z.object({
  postId: idSchema,
  replyId: idSchema.nullable(),
});

/** Marca la solución de una pregunta propia; sin `replyId`, la retira. */
export async function setSolution(solution: {
  postId: number;
  replyId: number | null;
}): Promise<ActionResult> {
  const input = solutionSchema.safeParse(solution);
  if (!input.success) return invalidInput(input.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_solution", {
    post_id: input.data.postId,
    reply_id: input.data.replyId ?? undefined,
  });
  if (error) return databaseFailure(error);

  refresh();
  return { ok: true, data: undefined };
}
