"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import {
  moderationSchema,
  type ModerationValues,
} from "@/features/moderation/schemas";
import {
  invalidInput,
  type ActionFailure,
  type ActionResult,
} from "@/lib/action-result";
import { removeUnusedFiles } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { z } from "@/lib/zod";

// La base de datos comprueba que quien llama es administrador; aquí solo se
// traduce el error.
const MESSAGES: Record<string, string> = {
  "42501": "No tienes permiso para retirar contenido. Recarga la página.",
  P0002: "Ya no existe o alguien lo retiró antes. Recarga la página.",
  "23514": "El motivo no es válido. Revísalo.",
};

function databaseFailure(error: { code: string }): ActionFailure {
  return { ok: false, message: MESSAGES[error.code] };
}

const contentSchema = moderationSchema.extend({ id: z.int().positive() });

/**
 * Borra la publicación con todo su hilo y avisa a su autor. No refresca: la
 * página abierta es la que se acaba de retirar.
 */
export async function moderatePost(
  id: number,
  values: ModerationValues,
): Promise<ActionResult> {
  const input = contentSchema.safeParse({ ...values, id });
  if (!input.success) return invalidInput(input.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("moderate_post", {
    post_id: input.data.id,
    reason: input.data.reason,
  });
  if (error) return databaseFailure(error);

  after(removeUnusedFiles);
  return { ok: true, data: undefined };
}

/** Borra una respuesta o un comentario y avisa a su autor. */
export async function moderateReply(
  id: number,
  values: ModerationValues,
): Promise<ActionResult> {
  const input = contentSchema.safeParse({ ...values, id });
  if (!input.success) return invalidInput(input.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("moderate_reply", {
    reply_id: input.data.id,
    reason: input.data.reason,
  });
  if (error) return databaseFailure(error);

  after(removeUnusedFiles);
  refresh();
  return { ok: true, data: undefined };
}

/** Quita la fotografía de otra persona y le avisa. */
export async function moderateAvatar(
  accountId: string,
  values: ModerationValues,
): Promise<ActionResult> {
  const input = moderationSchema
    .extend({ accountId: z.uuid() })
    .safeParse({ ...values, accountId });
  if (!input.success) return invalidInput(input.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("moderate_avatar", {
    account_id: input.data.accountId,
    reason: input.data.reason,
  });
  if (error) return databaseFailure(error);

  after(removeUnusedFiles);
  refresh();
  return { ok: true, data: undefined };
}
