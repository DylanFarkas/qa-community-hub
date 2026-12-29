import {
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
  type AuthError,
} from "@supabase/supabase-js";
import type { ActionFailure } from "@/lib/action-result";

const EMAIL_IN_USE = "Ya existe una cuenta con este correo.";
const SESSION_ENDED = "Tu sesión terminó. Vuelve a ingresar.";

const BY_FIELD: Record<string, ActionFailure["fieldErrors"]> = {
  user_already_exists: { email: EMAIL_IN_USE },
  email_exists: { email: EMAIL_IN_USE },
  email_address_invalid: { email: "Este correo no es válido. Usa otro." },
  weak_password: { password: "La contraseña no cumple los requisitos." },
  same_password: { password: "Elige una contraseña distinta de la actual." },
};

const GENERAL: Record<string, string> = {
  invalid_credentials: "El correo o la contraseña no son correctos.",
  over_request_rate_limit:
    "Hubo demasiados intentos. Espera unos minutos y vuelve a probar.",
  signup_disabled: "El registro está cerrado por ahora.",
  user_banned: "Esta cuenta está bloqueada. Habla con un administrador.",
  session_not_found: SESSION_ENDED,
  session_expired: SESSION_ENDED,
  refresh_token_not_found: SESSION_ENDED,
};

/** Traduce un error de Supabase Auth a lo que se muestra en el formulario. */
export function authFailure(error: AuthError): ActionFailure {
  if (isAuthRetryableFetchError(error)) {
    return {
      ok: false,
      message:
        "El servicio de cuentas no responde. Inténtalo de nuevo en unos minutos.",
    };
  }
  if (isAuthSessionMissingError(error)) {
    return { ok: false, message: SESSION_ENDED };
  }
  const code = error.code ?? "";
  if (BY_FIELD[code]) return { ok: false, fieldErrors: BY_FIELD[code] };
  return { ok: false, message: GENERAL[code] };
}
