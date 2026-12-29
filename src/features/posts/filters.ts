import type { QuestionStatus } from "@/features/posts/labels";
import { parsePostId } from "@/features/posts/paths";
import type { PostKind } from "@/features/posts/schemas";
import { z } from "@/lib/zod";

export const MAX_SEARCH_LENGTH = 200;

/** Lo que se busca en el muro. Null: sin filtrar por eso. */
export type PostFilters = {
  q: string | null;
  kind: PostKind | null;
  status: QuestionStatus | null;
  category: number | null;
  /** Nombre de usuario. */
  author: string | null;
  /** Días de Colombia, ambos incluidos: "2026-12-29". */
  from: string | null;
  to: string | null;
};

const filtersSchema = z.object({
  q: z.string().trim().min(1).max(MAX_SEARCH_LENGTH).nullable().catch(null),
  kind: z.enum(["question", "contribution"]).nullable().catch(null),
  status: z
    .enum(["pending", "in_conversation", "solved"])
    .nullable()
    .catch(null),
  category: z
    .string()
    .transform((value) => parsePostId(value))
    .nullable()
    .catch(null),
  author: z
    .string()
    .regex(/^[a-z0-9.]{2,30}$/)
    .nullable()
    .catch(null),
  // Postgres no acepta el año 0000.
  from: z.iso.date().startsWith("2").nullable().catch(null),
  to: z.iso.date().startsWith("2").nullable().catch(null),
});

/** Filtros de la dirección. Los que no son válidos se ignoran. */
export function parseFilters(
  params: Record<string, string | string[] | undefined>,
): PostFilters {
  return filtersSchema.parse(params);
}

export function filterParams(
  filters: PostFilters,
): Record<string, string | null> {
  const { category, ...rest } = filters;
  return { ...rest, category: category === null ? null : String(category) };
}

/** Cuántos filtros hay, sin contar el texto. */
export function countFilters(filters: PostFilters): number {
  return Object.entries(filters).filter(
    ([name, value]) => name !== "q" && value !== null,
  ).length;
}

/** Desde el primer instante de `from` hasta antes del día siguiente a `to`. */
export function dateRange({ from, to }: Pick<PostFilters, "from" | "to">) {
  // Colombia no cambia de hora en el año.
  const start = (day: string) => new Date(`${day}T00:00:00-05:00`);
  const end = to ? start(to) : null;
  end?.setUTCDate(end.getUTCDate() + 1);
  return {
    since: from ? start(from).toISOString() : null,
    until: end?.toISOString() ?? null,
  };
}
