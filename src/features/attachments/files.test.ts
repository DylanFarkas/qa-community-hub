import { describe, expect, it } from "vitest";
import {
  cleanFileName,
  fileReferencesSchema,
  formatFileSize,
  mimeTypeOf,
} from "./files";

describe("archivos adjuntos", () => {
  it("reconoce los tipos admitidos por su extensión", () => {
    expect(mimeTypeOf("Captura.PNG")).toBe("image/png");
    expect(mimeTypeOf("salida.log")).toBe("text/plain");
    for (const name of ["a.html", "a.svg", "a.exe", "zip", "a.png.js", "a.constructor", "a."]) {
      expect(mimeTypeOf(name), name).toBeNull();
    }
  });

  it("limpia el nombre y conserva la extensión al recortarlo", () => {
    expect(cleanFileName(" informe\u202Egnp.exe\n")).toBe("informegnp.exe");
    expect(cleanFileName("an\u0303o.pdf")).toBe("año.pdf");
    const long = cleanFileName(`${"á".repeat(300)}.pdf`);
    expect(long).toHaveLength(150);
    expect(long.endsWith("á.pdf")).toBe(true);
  });

  it("muestra el tamaño en unidades legibles", () => {
    expect(formatFileSize(10)).toBe("1 KB");
    expect(formatFileSize(340 * 1024)).toBe("340 KB");
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe("2,5 MB");
  });

  it("solo acepta rutas del almacenamiento", () => {
    const uuid = "00000000-0000-4000-8000-000000000001";
    const file = { path: `${uuid}/${uuid}`, name: "a.pdf" };
    expect(fileReferencesSchema.safeParse([file]).success).toBe(true);
    expect(
      fileReferencesSchema.safeParse([{ ...file, path: `../${uuid}` }]).success,
    ).toBe(false);
    expect(fileReferencesSchema.safeParse(Array(6).fill(file)).success).toBe(
      false,
    );
  });
});
