"use server";

import { refresh } from "next/cache";
import {
  categorySchema,
  type CategoryValues,
} from "@/features/categories/schemas";
import {
  invalidInput,
  type ActionFailure,
  type ActionResult,
} from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { z } from "@/lib/zod";

// La base de datos comprueba que quien llama es administrador; aquí solo se
// traduce el error.
const MESSAGES: Record<string, string> = {
  "42501": "No tienes permiso para cambiar las categorías. Recarga la página.",
  P0002: "Esta categoría ya no existe. Recarga la página.",
  P0001: "Es la única categoría activa. Activa otra antes de desactivarla.",
};

const NAME_ERRORS: Record<string, string> = {
  "23505": "Ya existe una categoría con este nombre.",
  "23514": "Usa letras o números, sin caracteres especiales ocultos.",
};

function databaseFailure({ code }: { code: string }): ActionFailure {
  return NAME_ERRORS[code]
    ? { ok: false, fieldErrors: { name: NAME_ERRORS[code] } }
    : { ok: false, message: MESSAGES[code] };
}

const idSchema = z.int().positive();

/** Crea una categoría o, con un id, cambia el nombre de esa. */
export async function saveCategory(
  id: number | null,
  values: CategoryValues,
): Promise<ActionResult> {
  const input = categorySchema
    .extend({ id: idSchema.nullable() })
    .safeParse({ ...values, id });
  if (!input.success) return invalidInput(input.error);

  const { name, id: categoryId } = input.data;
  const supabase = await createClient();
  const { error } =
    categoryId === null
      ? await supabase.rpc("create_category", { name })
      : await supabase.rpc("rename_category", {
          category_id: categoryId,
          name,
        });
  if (error) return databaseFailure(error);

  refresh();
  return { ok: true, data: undefined };
}

export async function setCategoryActive(
  id: number,
  isActive: boolean,
): Promise<ActionResult> {
  const input = z
    .object({ id: idSchema, isActive: z.boolean() })
    .safeParse({ id, isActive });
  if (!input.success) return invalidInput(input.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_category_active", {
    category_id: input.data.id,
    is_active: input.data.isActive,
  });
  if (error) return databaseFailure(error);

  refresh();
  return { ok: true, data: undefined };
}
