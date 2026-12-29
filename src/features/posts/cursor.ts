import { parsePostId } from "@/features/posts/paths";
import { z } from "@/lib/zod";

/** Última publicación de una página; la siguiente empieza después de ella. */
export type PostCursor = { createdAt: string; id: number };

// Postgres no acepta el año 0000, que en ISO 8601 es válido.
const timestampSchema = z.iso.datetime().startsWith("2");

/** "2026-12-29T12:14:26.664763Z_45" */
export function formatCursor({ createdAt, id }: PostCursor): string {
  // En una URL, "+" se lee como un espacio.
  return `${createdAt.replace("+00:00", "Z")}_${id}`;
}

/** Cursor de la dirección, o null si no es válido. */
export function parseCursor(
  value: string | string[] | undefined,
): PostCursor | null {
  if (typeof value !== "string") return null;
  const [timestamp, rawId, ...rest] = value.split("_");
  const createdAt = timestampSchema.safeParse(timestamp);
  const id = parsePostId(rawId ?? "");
  if (!createdAt.success || !id || rest.length > 0) return null;
  return { createdAt: createdAt.data, id };
}
