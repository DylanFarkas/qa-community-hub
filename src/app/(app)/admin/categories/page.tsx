import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/features/auth/session";
import { CategoryManager } from "@/features/categories/components/category-manager";
import { listManagedCategories } from "@/features/categories/queries";

export const metadata: Metadata = { title: "Categorías" };

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
    >
      <Categories />
    </Suspense>
  );
}

async function Categories() {
  await requireAdmin();
  const categories = await listManagedCategories();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Categorías</h1>
        <p className="text-sm text-muted-foreground">
          Una categoría desactivada no se puede elegir al publicar, pero se
          conserva en lo que ya la usa.
        </p>
      </div>
      <CategoryManager categories={categories} />
    </div>
  );
}
