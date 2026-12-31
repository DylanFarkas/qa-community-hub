"use server";

import { refresh } from "next/cache";
import { invalidInput, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { z } from "@/lib/zod";

const idSchema = z.int().positive();
const favoriteSchema = z.object({
  target: z.union([
    z.strictObject({ post_id: idSchema }),
    z.strictObject({ reply_id: idSchema }),
  ]),
  isSaved: z.boolean(),
});

export type FavoriteTarget = { post_id: number } | { reply_id: number };

/**
 * Guarda o retira un favorito de quien hace la petición. Actualiza la página,
 * salvo que se quiera poder deshacer: ahí lo retirado debe seguir en su lugar.
 */
export async function setFavorite(
  target: FavoriteTarget,
  isSaved: boolean,
  shouldRefresh = true,
): Promise<ActionResult> {
  const input = favoriteSchema.safeParse({ target, isSaved });
  if (!input.success) return invalidInput(input.error);

  const row: { post_id: number | null; reply_id: number | null } = {
    post_id: null,
    reply_id: null,
    ...input.data.target,
  };
  const favorites = (await createClient()).from("favorites");
  // Las reglas de acceso limitan ambas operaciones a los favoritos propios.
  const { error } = input.data.isSaved
    ? await favorites.insert(row)
    : await favorites.delete().match(input.data.target);
  // 23505: ya estaba guardado, por ejemplo desde otra pestaña.
  if (error && error.code !== "23505") {
    return {
      ok: false,
      message: "No se pudo cambiar. Recarga la página e inténtalo de nuevo.",
    };
  }

  if (shouldRefresh) refresh();
  return { ok: true, data: undefined };
}
