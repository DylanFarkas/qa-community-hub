"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import {
  fileReferencesSchema,
  type FileReference,
} from "@/features/attachments/files";
import { parsePostReference } from "@/features/posts/paths";
import {
  createPostSchema,
  duplicateSchema,
  editPostSchema,
  type CreatePostValues,
  type DuplicateValues,
  type EditPostValues,
} from "@/features/posts/schemas";
import { parseTags } from "@/features/posts/tags";
import {
  invalidInput,
  NO_ACCESS_MESSAGE,
  type ActionFailure,
  type ActionResult,
} from "@/lib/action-result";
import { removeUnusedFiles } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { z } from "@/lib/zod";

// La base de datos comprueba que la cuenta esté activa y que la publicación sea
// de quien la cambia; aquí solo se traduce el error.
const MESSAGES: Record<string, string> = {
  "42501": NO_ACCESS_MESSAGE,
  P0002: "Esta publicación ya no existe o no es tuya.",
  "22023":
    "La categoría, las etiquetas o un archivo ya no están disponibles. Revísalos.",
  "23505": "Un archivo ya se usó en otro mensaje. Quítalo y vuelve a elegirlo.",
  P0001: "Ya tiene respuestas, así que no se puede eliminar.",
  "23514": "Hay datos que no son válidos. Revisa el formulario.",
};

function databaseFailure(error: { code: string }): ActionFailure {
  return { ok: false, message: MESSAGES[error.code] };
}

const postIdSchema = z.int().positive();

export async function createPost(
  values: CreatePostValues,
  files: FileReference[],
): Promise<ActionResult<{ id: number }>> {
  const input = createPostSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);
  const attached = fileReferencesSchema.safeParse(files);
  if (!attached.success) return invalidInput(attached.error);

  const { kind, title, body, categoryId, tags } = input.data;
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("create_post", {
    kind,
    title,
    body,
    category_id: Number(categoryId),
    tags: parseTags(tags),
    files: attached.data,
  });
  if (error) return databaseFailure(error);

  refresh();
  return { ok: true, data: { id } };
}

export async function updatePost(
  postId: number,
  values: EditPostValues,
  /** Los que deben quedar: los que falten se quitan. */
  files: FileReference[],
): Promise<ActionResult> {
  const id = postIdSchema.safeParse(postId);
  if (!id.success) return invalidInput(id.error);
  const input = editPostSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);
  const attached = fileReferencesSchema.safeParse(files);
  if (!attached.success) return invalidInput(attached.error);

  const { title, body, categoryId, tags } = input.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_post", {
    post_id: id.data,
    title,
    body,
    category_id: Number(categoryId),
    tags: parseTags(tags),
    files: attached.data,
  });
  if (error) return databaseFailure(error);

  after(removeUnusedFiles);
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

  after(removeUnusedFiles);
  return { ok: true, data: undefined };
}

/**
 * Indica de qué pregunta es duplicada; con null, quita la marca. Solo para
 * administradores: lo comprueba la base de datos.
 */
export async function setDuplicate(
  postId: number,
  values: DuplicateValues | null,
): Promise<ActionResult> {
  const id = postIdSchema.safeParse(postId);
  if (!id.success) return invalidInput(id.error);
  const input = duplicateSchema.nullable().safeParse(values);
  if (!input.success) return invalidInput(input.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_duplicate", {
    post_id: id.data,
    original_id:
      (input.data && parsePostReference(input.data.original)) ?? undefined,
  });
  if (error?.code === "22023") {
    return {
      ok: false,
      fieldErrors: {
        original:
          "Debe ser otra pregunta que exista y no sea, a su vez, duplicada.",
      },
    };
  }
  if (error?.code === "42501") {
    return {
      ok: false,
      message: "No tienes permiso para marcarla. Recarga la página.",
    };
  }
  if (error) return databaseFailure(error);

  refresh();
  return { ok: true, data: undefined };
}
