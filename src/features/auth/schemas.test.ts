import { describe, expect, it } from "vitest";
import { newPasswordSchema, signInSchema, signUpSchema } from "./schemas";

function passwordError(password: string) {
  return newPasswordSchema.safeParse(password).error?.issues[0]?.message;
}

describe("contraseña nueva", () => {
  it.each(["Prueba#1", "aB3-aaaa", "Con espacio 1!", "Mi_Ñandú_2026"])(
    "acepta %j",
    (password) => {
      expect(passwordError(password)).toBeUndefined();
    },
  );

  it("dice en un solo mensaje todo lo que falta", () => {
    expect(passwordError("")).toBe(
      "Falta: mínimo 8 caracteres, una minúscula, una mayúscula, un número y un símbolo.",
    );
    expect(passwordError("contrasena1")).toBe(
      "Falta: una mayúscula y un símbolo.",
    );
    expect(passwordError("Pru#1")).toBe("Falta: mínimo 8 caracteres.");
  });

  it("no cuenta la ñ ni las tildes como letras, igual que Supabase", () => {
    expect(passwordError("ÑÁÉÍñáé#1A")).toBe("Falta: una minúscula.");
    expect(passwordError("Ñandú_2026")).toBe("Falta: una mayúscula.");
  });

  it("rechaza las que superan el límite de Supabase", () => {
    expect(passwordError(`Aa1#${"a".repeat(68)}`)).toBeUndefined();
    expect(passwordError(`Aa1#${"a".repeat(69)}`)).toMatch(/demasiado larga/);
    expect(passwordError(`Aa1#${"ñ".repeat(35)}`)).toMatch(/demasiado larga/);
  });
});

describe("registro", () => {
  it("limpia el nombre y las mayúsculas del correo", () => {
    const result = signUpSchema.parse({
      fullName: "  Ana \n Pérez\u202E ",
      email: " Ana@Prueba.CO ",
      password: "Prueba#1",
    });

    expect(result).toMatchObject({
      fullName: "Ana Pérez",
      email: "ana@prueba.co",
    });
  });
});

describe("ingreso", () => {
  it("no aplica las reglas de contraseña nueva", () => {
    const input = { email: "ana@prueba.co", password: "corta" };

    expect(signInSchema.safeParse(input).success).toBe(true);
  });
});
