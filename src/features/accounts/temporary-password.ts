import { randomInt } from "node:crypto";
import { newPasswordSchema } from "@/features/auth/schemas";

// Sin 0/O ni 1/l/I, que se confunden al copiarla a mano.
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomGroup(): string {
  return Array.from(
    { length: 4 },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join("");
}

/** Contraseña al azar que cumple los requisitos: "Kf7m-Qz3t-Wp9r". */
export function generateTemporaryPassword(): string {
  let password: string;
  do {
    password = [randomGroup(), randomGroup(), randomGroup()].join("-");
  } while (!newPasswordSchema.safeParse(password).success);
  return password;
}
