"use server";

import { refresh } from "next/cache";
import { generateTemporaryPassword } from "@/features/accounts/temporary-password";
import { authFailure } from "@/features/auth/auth-failure";
import {
  invalidInput,
  type ActionFailure,
  type ActionResult,
} from "@/lib/action-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { z } from "@/lib/zod";

// La base de datos comprueba que quien llama es administrador y que no se trata
// de su propia cuenta; aquí solo se traduce el error.
const MESSAGES: Record<string, string> = {
  "42501": "No tienes permiso para administrar cuentas. Recarga la página.",
  P0002: "Esta cuenta cambió o ya no existe. Recarga la página.",
};

function databaseFailure(error: { code: string }): ActionFailure {
  return { ok: false, message: MESSAGES[error.code] };
}

const statusSchema = z.object({
  accountId: z.uuid(),
  status: z.enum(["active", "inactive"]),
});

export async function setAccountStatus(
  values: z.input<typeof statusSchema>,
): Promise<ActionResult> {
  const input = statusSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_account_status", {
    account_id: input.data.accountId,
    new_status: input.data.status,
  });
  if (error) return databaseFailure(error);

  refresh();
  return { ok: true, data: undefined };
}

/** Cambia la contraseña por una temporal y la devuelve; no se guarda. */
export async function createTemporaryPassword(
  accountId: string,
): Promise<ActionResult<{ password: string }>> {
  const input = z.object({ accountId: z.uuid() }).safeParse({ accountId });
  if (!input.success) return invalidInput(input.error);

  // Va primero: comprueba los permisos y evita que exista una contraseña
  // temporal que dé acceso sin cambiarla.
  const supabase = await createClient();
  const { error } = await supabase.rpc("require_password_change", {
    account_id: input.data.accountId,
  });
  if (error) return databaseFailure(error);

  // Supabase cierra las sesiones abiertas de esa persona.
  const password = generateTemporaryPassword();
  const { error: authError } =
    await createAdminClient().auth.admin.updateUserById(input.data.accountId, {
      password,
    });
  if (authError) return authFailure(authError);

  refresh();
  return { ok: true, data: { password } };
}
