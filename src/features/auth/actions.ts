"use server";

import { authFailure } from "@/features/auth/auth-failure";
import { checkPassword } from "@/features/auth/check-password";
import {
  changePasswordSchema,
  replacePasswordSchema,
  signInSchema,
  signUpSchema,
  type ChangePasswordValues,
  type ReplacePasswordValues,
  type SignInValues,
  type SignUpValues,
} from "@/features/auth/schemas";
import { requireActiveUser } from "@/features/auth/session";
import { invalidInput, type ActionResult } from "@/lib/action-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function signIn(values: SignInValues): Promise<ActionResult> {
  const input = signInSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) return authFailure(error);

  return { ok: true, data: undefined };
}

export async function signUp(values: SignUpValues): Promise<ActionResult> {
  const input = signUpSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);

  const { email, password, fullName } = input.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // El estado y el rol los pone la base de datos; aquí solo va el nombre.
    options: { data: { full_name: fullName } },
  });
  if (error) return authFailure(error);

  // Ocurre si en Supabase se vuelve a exigir la confirmación por correo.
  if (!data.session) {
    return {
      ok: false,
      message:
        "La cuenta se creó, pero falta confirmar el correo. Habla con un administrador.",
    };
  }
  return { ok: true, data: undefined };
}

/** Reemplaza la contraseña temporal. Supabase cierra las demás sesiones. */
export async function changePassword(
  values: ChangePasswordValues,
): Promise<ActionResult> {
  const input = changePasswordSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.updateUser(input.data);
  if (error) return authFailure(error);

  // Con la clave secreta: si cada persona pudiera desmarcarla, también podría
  // hacerlo sin cambiar la contraseña.
  const { error: profileError } = await createAdminClient()
    .from("profiles")
    .update({ must_change_password: false })
    .eq("id", data.user.id);
  if (profileError) {
    console.error("No se pudo desmarcar la contraseña temporal", profileError);
    return {
      ok: false,
      message:
        "La contraseña cambió, pero no se pudo completar el ingreso. Escribe otra distinta e inténtalo de nuevo.",
    };
  }
  return { ok: true, data: undefined };
}

/**
 * Cambia la contraseña de quien ya usa la aplicación. Pide la actual para que
 * no baste con encontrar un equipo con la sesión abierta.
 */
export async function replacePassword(
  values: ReplacePasswordValues,
): Promise<ActionResult> {
  const input = replacePasswordSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);

  const { currentPassword, password } = input.data;
  const user = await requireActiveUser();
  const checkError = await checkPassword(user.email, currentPassword);
  if (checkError?.code === "invalid_credentials") {
    return {
      ok: false,
      fieldErrors: { currentPassword: "No es tu contraseña actual." },
    };
  }
  if (checkError) return authFailure(checkError);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return authFailure(error);
  return { ok: true, data: undefined };
}
