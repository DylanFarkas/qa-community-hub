import { singleLine } from "@/lib/single-line";
import { z } from "@/lib/zod";

// Deben coincidir con Authentication > Sign In / Providers > Email en Supabase,
// que es quien las hace cumplir.
const MIN_LENGTH = 8;
const MAX_BYTES = 72;
const REQUIREMENTS: [RegExp, string][] = [
  [/[a-z]/, "una minúscula"],
  [/[A-Z]/, "una mayúscula"],
  [/[0-9]/, "un número"],
  [/[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/, "un símbolo"],
];

export const PASSWORD_HINT =
  "Al menos 8 caracteres, con mayúscula, minúscula, número y símbolo.";

const list = new Intl.ListFormat("es", { type: "conjunction" });

/** Contraseña nueva. Para ingresar no se usa: solo se exige que no esté vacía. */
export const newPasswordSchema = z.string().check((ctx) => {
  const password = ctx.value;
  const missing = REQUIREMENTS.filter(([rule]) => !rule.test(password)).map(
    ([, name]) => name,
  );
  if (password.length < MIN_LENGTH) {
    missing.unshift(`mínimo ${MIN_LENGTH} caracteres`);
  }

  if (missing.length > 0) {
    ctx.issues.push({
      code: "custom",
      input: password,
      message: `Falta: ${list.format(missing)}.`,
    });
  } else if (new TextEncoder().encode(password).length > MAX_BYTES) {
    ctx.issues.push({
      code: "custom",
      input: password,
      message: "La contraseña es demasiado larga.",
    });
  }
});

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Escribe un correo válido."));

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Escribe tu contraseña."),
});

export const signUpSchema = z.object({
  fullName: z
    .string()
    .overwrite(singleLine)
    .min(2, "Escribe el nombre completo.")
    .max(80, "Usa 80 caracteres como máximo."),
  email: emailSchema,
  password: newPasswordSchema,
});

export const changePasswordSchema = z.object({ password: newPasswordSchema });

export const replacePasswordSchema = changePasswordSchema.extend({
  currentPassword: z.string().min(1, "Escribe tu contraseña actual."),
});

export type SignInValues = z.input<typeof signInSchema>;
export type SignUpValues = z.input<typeof signUpSchema>;
export type ChangePasswordValues = z.input<typeof changePasswordSchema>;
export type ReplacePasswordValues = z.input<typeof replacePasswordSchema>;
