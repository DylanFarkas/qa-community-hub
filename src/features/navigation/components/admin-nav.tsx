"use client";

import { ShieldCheckIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ACCOUNTS_PATH } from "@/features/accounts/paths";
import { ADMIN_SECTIONS } from "@/features/admin/sections";
import { NavGroup } from "@/features/navigation/components/nav-group";
import { currentSection } from "@/features/navigation/current-section";

/** Administración y sus secciones, que se abren al entrar en ella. */
export function AdminNav({ accountsCount }: { accountsCount: ReactNode }) {
  const pathname = usePathname();
  const isInAdmin = currentSection(pathname) === ACCOUNTS_PATH;
  const [wasInAdmin, setWasInAdmin] = useState(isInAdmin);
  const [isOpen, setIsOpen] = useState(isInAdmin);
  if (isInAdmin !== wasInAdmin) {
    setWasInAdmin(isInAdmin);
    setIsOpen(isInAdmin);
  }

  return (
    <NavGroup
      href={ACCOUNTS_PATH}
      icon={<ShieldCheckIcon aria-hidden />}
      label="Administración"
      count={accountsCount}
      listLabel="Secciones de administración"
      items={ADMIN_SECTIONS.map((section) => ({
        ...section,
        isCurrent: section.href === pathname,
        count: section.href === ACCOUNTS_PATH && accountsCount,
      }))}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      className="mt-4"
    />
  );
}
