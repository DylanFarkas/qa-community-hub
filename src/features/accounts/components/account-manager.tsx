"use client";

import { SearchIcon } from "lucide-react";
import { useRef, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import {
  AccountDialog,
  type AccountAction,
  type AccountRequest,
} from "@/features/accounts/components/account-dialog";
import { AccountTable } from "@/features/accounts/components/account-table";
import { EditAccountDialog } from "@/features/accounts/components/edit-account-dialog";
import { PendingAccounts } from "@/features/accounts/components/pending-accounts";
import type { AccountSummary } from "@/features/accounts/queries";
import { searchAccounts } from "@/features/accounts/search";
import { TAB_CLASS } from "@/features/posts/components/tab-class";
import { notify } from "@/lib/notify";

const TABS = [
  { status: "active", label: "Activas", empty: "No hay cuentas activas" },
  {
    status: "inactive",
    label: "Desactivadas",
    empty: "No hay cuentas desactivadas",
  },
] as const;

/** Abre un diálogo sobre una cuenta; `opener` es el botón que se usó. */
export type OpenAccountDialog = (
  account: AccountSummary,
  action: AccountAction | "edit",
  opener: HTMLElement | null,
) => void;

export function AccountManager({
  accounts,
  viewerId,
}: {
  accounts: AccountSummary[];
  viewerId: string;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);
  const [searchText, setSearchText] = useState("");
  const [request, setRequest] = useState<AccountRequest | null>(null);
  const [edited, setEdited] = useState<AccountSummary | null>(null);
  /** Distingue cada vez que se abre un diálogo, para empezarlo de cero. */
  const [openCount, setOpenCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const openerRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const found = searchAccounts(accounts, searchText);
  const shown = found.filter(({ status }) => status === tab.status);

  const openDialog: OpenAccountDialog = (account, action, opener) => {
    openerRef.current = opener;
    setRequest(action === "edit" ? null : { account, action });
    setEdited(action === "edit" ? account : null);
    setOpenCount((count) => count + 1);
    notify.clear();
    setIsOpen(true);
  };

  const dialog = {
    open: isOpen,
    onClose: () => setIsOpen(false),
    onDone: (message: string) => {
      setIsOpen(false);
      notify.success(message);
    },
    /** Al botón que lo abrió o, si su cuenta cambió de lista, a la pestaña. */
    finalFocus: () =>
      openerRef.current?.isConnected
        ? openerRef.current
        : (tabsRef.current?.querySelector<HTMLElement>("[aria-current]") ??
          null),
  };

  return (
    <>
      <PendingAccounts
        accounts={accounts.filter(({ status }) => status === "pending")}
        onAction={openDialog}
      />

      <div className="mt-10 mb-2 flex flex-wrap items-center justify-between gap-3">
        <div
          ref={tabsRef}
          role="group"
          aria-label="Mostrar"
          className="flex gap-0.5"
        >
          {TABS.map((option) => (
            <button
              key={option.status}
              type="button"
              aria-current={option === tab ? "true" : undefined}
              onClick={() => setTab(option)}
              className={TAB_CLASS}
            >
              {option.label}
              <span className="text-[0.8125rem] font-normal tabular-nums opacity-75">
                {found.filter(({ status }) => status === option.status).length}
              </span>
            </button>
          ))}
        </div>
        <div className="relative w-full @2xl:w-60">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-2.25 left-3 size-4.5 stroke-[1.75] text-muted-foreground"
          />
          <input
            type="search"
            aria-label="Buscar una persona"
            placeholder="Buscar una persona"
            autoComplete="off"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className="h-9 w-full rounded-[10px] pr-3 pl-10 text-base ring-1 ring-input outline-none ring-inset placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
          />
        </div>
      </div>

      {shown.length > 0 ? (
        <AccountTable
          label={tab.label}
          accounts={shown}
          viewerId={viewerId}
          onAction={openDialog}
        />
      ) : (
        <EmptyState
          title={searchText.trim() ? "Nadie coincide con la búsqueda" : tab.empty}
        />
      )}

      {request && <AccountDialog key={openCount} request={request} {...dialog} />}
      {edited && <EditAccountDialog key={openCount} account={edited} {...dialog} />}
    </>
  );
}
