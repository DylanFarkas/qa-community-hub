import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ManagedCategory = {
  id: number;
  name: string;
  isActive: boolean;
  postCount: number;
};

/** Todas las categorías, también las desactivadas, con su uso. */
export async function listManagedCategories(): Promise<ManagedCategory[]> {
  const supabase = await createClient();
  const [categories, usage] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, is_active")
      .order("position")
      .order("name"),
    supabase.rpc("category_usage"),
  ]);
  const error = categories.error ?? usage.error;
  if (error) throw new Error("No se pudieron leer las categorías", { cause: error });

  const postCounts = new Map(
    usage.data?.map(({ category_id, posts }) => [category_id, posts]),
  );
  return (categories.data ?? []).map(({ id, name, is_active }) => ({
    id,
    name,
    isActive: is_active,
    postCount: postCounts.get(id) ?? 0,
  }));
}
