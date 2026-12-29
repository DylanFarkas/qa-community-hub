"use client";

import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AccountDialog,
  type AccountAction,
  type AccountRequest,
} from "@/features/accounts/components/account-dialog";
import { EditAccountDialog } from "@/features/accounts/components/edit-account-dialog";
import type { AccountSummary } from "@/features/accounts/queries";

type Status = AccountSummary["status"];

const SECTIONS: { status: Status; title: string; empty: string }[] = [
  {
    status: "pending",
    title: "Pendientes de aprobación",
    empty: "No hay cuentas por aprobar.",
  },
  { status: "active", title: "Activas", empty: "No hay cuentas activas." },
  {
    status: "inactive",
    title: "Desactivadas",
    empty: "No hay cuentas desactivadas.",
  },
];

const ACTIONS: Record<
  Status,
  { action: AccountAction; label: string; primary?: boolean }[]
> = {
  pending: [
    { action: "approve", label: "Activar", primary: true },
    { action: "reject", label: "Rechazar" },
  ],
  active: [
    { action: "resetPassword", label: "Contraseña temporal" },
    { action: "deactivate", label: "Desactivar" },
  ],
  inactive: [{ action: "reactivate", label: "Activar" }],
};

export function AccountList({
  accounts,
  viewerId,
}: {
  accounts: AccountSummary[];
  viewerId: string;
}) {
  const [request, setRequest] = useState<AccountRequest | null>(null);
  const [requestCount, setRequestCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [edited, setEdited] = useState<AccountSummary | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const noticeRef = useRef<HTMLParagraphElement>(null);

  function openDialog(account: AccountSummary, action: AccountAction) {
    setRequest({ account, action });
    setRequestCount((count) => count + 1);
    setNotice("");
    setIsOpen(true);
  }

  function openEditor(account: AccountSummary) {
    setEdited(account);
    setRequestCount((count) => count + 1);
    setNotice("");
    setIsEditing(true);
  }

  return (
    <>
      <p
        ref={noticeRef}
        role="status"
        tabIndex={-1}
        className="rounded-lg text-sm text-primary outline-none empty:absolute not-empty:bg-primary/5 not-empty:px-3 not-empty:py-2"
      >
        {notice}
      </p>

      {SECTIONS.map(({ status, title, empty }) => {
        const group = accounts.filter((account) => account.status === status);
        return (
          <section key={status} aria-labelledby={`accounts-${status}`}>
            <h2 id={`accounts-${status}`} className="font-semibold">
              {title}{" "}
              <span className="font-normal text-muted-foreground">
                ({group.length})
              </span>
            </h2>
            {group.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">{empty}</p>
            ) : (
              <ul className="mt-2 divide-y rounded-xl border">
                {group.map((account) => (
                  <AccountItem
                    key={account.id}
                    account={account}
                    isViewer={account.id === viewerId}
                    onAction={(action) => openDialog(account, action)}
                    onEdit={() => openEditor(account)}
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}

      {request && (
        <AccountDialog
          key={requestCount}
          request={request}
          open={isOpen}
          onClose={() => setIsOpen(false)}
          onDone={(message) => {
            setIsOpen(false);
            setNotice(message);
          }}
          noticeRef={noticeRef}
        />
      )}
      {edited && (
        <EditAccountDialog
          key={`edit-${requestCount}`}
          account={edited}
          open={isEditing}
          onClose={() => setIsEditing(false)}
          onDone={(message) => {
            setIsEditing(false);
            setNotice(message);
          }}
          noticeRef={noticeRef}
        />
      )}
    </>
  );
}

function AccountItem({
  account,
  isViewer,
  onAction,
  onEdit,
}: {
  account: AccountSummary;
  isViewer: boolean;
  onAction: (action: AccountAction) => void;
  onEdit: () => void;
}) {
  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium break-words">{account.fullName}</span>
          {isViewer && <Badge variant="outline">Tú</Badge>}
          {account.role === "admin" && (
            <Badge variant="secondary">Administrador</Badge>
          )}
          {account.mustChangePassword && (
            <Badge variant="outline">Debe cambiar la contraseña</Badge>
          )}
        </div>
        {account.jobTitle && (
          <p className="text-sm break-words">{account.jobTitle}</p>
        )}
        <p className="text-sm break-all text-muted-foreground">
          {account.email}
        </p>
        <p className="text-sm text-muted-foreground">
          Se registró el {account.registeredOn}
        </p>
      </div>
      {/* Nadie administra su propia cuenta: así siempre queda un admin. */}
      {!isViewer && (
        <div className="flex shrink-0 flex-wrap gap-2">
          {ACTIONS[account.status].map(({ action, label, primary }) => (
            <Button
              key={action}
              variant={primary ? "default" : "outline"}
              onClick={() => onAction(action)}
            >
              {label}
              <span className="sr-only"> ({account.fullName})</span>
            </Button>
          ))}
          <Button variant="outline" onClick={onEdit}>
            Editar
            <span className="sr-only"> ({account.fullName})</span>
          </Button>
        </div>
      )}
    </li>
  );
}
