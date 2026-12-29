"use server";

import { refresh } from "next/cache";
import {
  createPostSchema,
  editPostSchema,
  type CreatePostValues,
  type EditPostValues,
} from "@/features/posts/schemas";
import { parseTags } from "@/features/posts/tags";
import {
  invalidInput,
  NO_ACCESS_MESSAGE,
  type ActionFailure,
  type ActionResult,
} from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { z } from "@/lib/zod";

// La base de datos comprueba que la cuenta esté activa y que la publicación sea
// de quien la cambia; aquí solo se traduce el error.
const MESSAGES: Record<string, string> = {
  "42501": NO_ACCESS_MESSAGE,
  P0002: "Esta publicación ya no existe o no es tuya.",
  "22023":
    "La categoría ya no está disponible o las etiquetas no son válidas. Revísalas.",
  P0001: "Ya tiene respuestas, así que no se puede eliminar.",
  "23514": "Hay datos que no son válidos. Revisa el formulario.",
};

function databaseFailure(error: { code: string }): ActionFailure {
  return { ok: false, message: MESSAGES[error.code] };
}

const postIdSchema = z.int().positive();

export async function createPost(
  values: CreatePostValues,
): Promise<ActionResult<{ id: number }>> {
  const input = createPostSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);

  const { kind, title, body, categoryId, tags } = input.data;
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("create_post", {
    kind,
    title,
    body,
    category_id: Number(categoryId),
    tags: parseTags(tags),
  });
  if (error) return databaseFailure(error);

  refresh();
  return { ok: true, data: { id } };
}

export async function updatePost(
  postId: number,
  values: EditPostValues,
): Promise<ActionResult> {
  const id = postIdSchema.safeParse(postId);
  if (!id.success) return invalidInput(id.error);
  const input = editPostSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);

  const { title, body, categoryId, tags } = input.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_post", {
    post_id: id.data,
    title,
    body,
    category_id: Number(categoryId),
    tags: parseTags(tags),
  });
  if (error) return databaseFailure(error);

  refresh();
  return { ok: true, data: undefined };
}

/** No refresca: la página abierta es la que se acaba de eliminar. */
export async function deletePost(postId: number): Promise<ActionResult> {
  const id = postIdSchema.safeParse(postId);
  if (!id.success) return invalidInput(id.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_post", { post_id: id.data });
  if (error) return databaseFailure(error);

  return { ok: true, data: undefined };
}
