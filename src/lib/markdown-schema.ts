import { z } from "@/lib/zod";

/** Texto largo en Markdown, con las mismas reglas que la base de datos. */
export function markdownSchema({
  max,
  required,
}: {
  max: number;
  required: string;
}) {
  return (
    z
      .string()
      // Conserva la sangría del principio, que en Markdown significa código.
      .overwrite((value) => value.replace(/\r\n?/g, "\n").trimEnd())
      .refine((value) => value.trim() !== "", { error: required, abort: true })
      .max(max, `Usa ${max.toLocaleString("es-CO")} caracteres como máximo.`)
  );
}
