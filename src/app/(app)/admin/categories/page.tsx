import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { requireAdmin } from "@/features/auth/session";
import { CategoryManager } from "@/features/categories/components/category-manager";
import { listManagedCategories } from "@/features/categories/queries";

export const metadata: Metadata = { title: "Categorías" };

export default function CategoriesPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Categories />
    </Suspense>
  );
}

async function Categories() {
  await requireAdmin();
  return <CategoryManager categories={await listManagedCategories()} />;
}
