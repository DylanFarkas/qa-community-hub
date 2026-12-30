"use client";

import { SearchIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { HOME_PATH } from "@/features/auth/paths";
import { NavLink } from "@/features/navigation/components/nav-link";
import { focusPostSearch, POST_SEARCH_ID } from "@/features/posts/search-field";

/** Lleva al buscador del muro y deja el cursor en él. */
export function SearchLink() {
  const pathname = usePathname();

  return (
    <NavLink
      href={`${HOME_PATH}#${POST_SEARCH_ID}`}
      icon={<SearchIcon aria-hidden />}
      label="Buscar"
      onClick={(event) => {
        // En el muro no se navega, para conservar los filtros.
        if (pathname === HOME_PATH && focusPostSearch()) event.preventDefault();
      }}
    />
  );
}
