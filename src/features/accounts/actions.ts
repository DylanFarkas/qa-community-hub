"use server";

import { refresh } from "next/cache";
import {
  accountSchema,
  newAccountSchema,
  type AccountValues,
  type NewAccountValues,
} from "@/features/accounts/schemas";
import { generateTemporaryPassword } from "@/features/accounts/temporary-password";
import { authFailure } from "@/features/auth/auth-failure";
import { requireAdmin } from "@/features/auth/session";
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
  "23514": "Revisa el nombre y el cargo: hay caracteres que no se admiten.",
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

/** Corrige los datos de otra persona. */
export async function updateAccount(
  accountId: string,
  values: AccountValues,
): Promise<ActionResult> {
  const input = accountSchema
    .extend({ accountId: z.uuid() })
    .safeParse({ ...values, accountId });
  if (!input.success) return invalidInput(input.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_account", {
    account_id: input.data.accountId,
    new_full_name: input.data.fullName,
    new_job_title: input.data.jobTitle,
    new_role: input.data.role,
  });
  if (error) return databaseFailure(error);

  refresh();
  return { ok: true, data: undefined };
}

/** Registra una cuenta activa y devuelve su contraseña temporal. */
export async function createAccount(
  values: NewAccountValues,
): Promise<ActionResult<{ password: string }>> {
  const input = newAccountSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);
  // Lo que sigue usa la clave secreta, que no comprueba permisos.
  await requireAdmin();

  const password = generateTemporaryPassword();
  const { data, error } = await createAdminClient().auth.admin.createUser({
    email: input.data.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: input.data.fullName },
  });
  if (error) return authFailure(error);

  // Nace pendiente, sin acceso. Si algo falla de aquí en adelante, nadie
  // conoce la contraseña: basta con generar otra desde la lista.
  const supabase = await createClient();
  const account = { account_id: data.user.id };
  const activation = await supabase.rpc("set_account_status", {
    ...account,
    new_status: "active",
  });
  const { error: databaseError } = activation.error
    ? activation
    : await supabase.rpc("require_password_change", account);

  refresh();
  if (databaseError) {
    console.error("No se pudo terminar el registro", databaseError);
    return {
      ok: false,
      message:
        "La cuenta se creó, pero falta activarla o darle una contraseña temporal. Búscala en la lista.",
    };
  }
  return { ok: true, data: { password } };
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
