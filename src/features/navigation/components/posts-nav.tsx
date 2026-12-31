"use client";

import { MessagesSquareIcon } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { HOME_PATH } from "@/features/auth/paths";
import { NavGroup } from "@/features/navigation/components/nav-group";
import { feedPath } from "@/features/posts/paths";
import type { Category } from "@/features/posts/queries";

/** Publicaciones y, al abrirla, sus categorías. */
export function PostsNav({ categories }: { categories: Category[] }) {
  const pathname = usePathname();
  const filtered = useSearchParams().get("category");
  const [isOpen, setIsOpen] = useState(false);
  const currentId = pathname === HOME_PATH ? filtered : null;

  return (
    <NavGroup
      href={HOME_PATH}
      icon={<MessagesSquareIcon aria-hidden />}
      label="Publicaciones"
      listLabel="Categorías"
      items={categories.map(({ id, name }) => ({
        href: feedPath(null, { category: String(id) }),
        label: name,
        isCurrent: String(id) === currentId,
      }))}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
    />
  );
}
