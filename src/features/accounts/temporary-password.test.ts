import { expect, it } from "vitest";
import { newPasswordSchema } from "@/features/auth/schemas";
import { generateTemporaryPassword } from "./temporary-password";

it("genera contraseñas distintas que cumplen los requisitos", () => {
  const passwords = Array.from({ length: 500 }, generateTemporaryPassword);

  expect(new Set(passwords).size).toBe(500);
  for (const password of passwords) {
    expect(password).toMatch(/^[a-zA-Z2-9]{4}(-[a-zA-Z2-9]{4}){2}$/);
    expect(newPasswordSchema.safeParse(password).success).toBe(true);
  }
});
