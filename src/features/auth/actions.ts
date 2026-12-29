"use server";

import { authFailure } from "@/features/auth/auth-failure";
import {
  signInSchema,
  signUpSchema,
  type SignInValues,
  type SignUpValues,
} from "@/features/auth/schemas";
import { invalidInput, type ActionResult } from "@/lib/action-result";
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
