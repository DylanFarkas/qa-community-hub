import {
  KeyRoundIcon,
  PencilIcon,
  UserRoundCheckIcon,
  UserRoundXIcon,
} from "lucide-react";
import { useRef } from "react";
import { ActionMenu, ActionMenuItem } from "@/components/action-menu";
import type { AccountAction } from "@/features/accounts/components/account-dialog";
import type { OpenAccountDialog } from "@/features/accounts/components/account-manager";
import type { AccountSummary } from "@/features/accounts/queries";
import { MemberAvatar } from "@/features/members/components/member-avatar";

type AccountTableProps = {
  label: string;
  accounts: AccountSummary[];
  viewerId: string;
  onAction: OpenAccountDialog;
};

/** Con poco ancho, el correo pasa bajo el nombre. */
export function AccountTable({
  label,
  accounts,
  viewerId,
  onAction,
}: AccountTableProps) {
  return (
    <table aria-label={label} className="w-full text-left text-sm/5">
      <thead className="sr-only @2xl:not-sr-only @2xl:table-header-group">
        <tr className="text-[0.8125rem] text-muted-foreground *:h-10 *:pr-4 *:font-normal">
          <th scope="col">Persona</th>
          <th scope="col" className="hidden @2xl:table-cell">
            Correo
          </th>
          <th scope="col" className="hidden @2xl:table-cell">
            Se registró
          </th>
          <th scope="col">
            <span className="sr-only">Acciones</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {accounts.map((account) => (
          <AccountRow
            key={account.id}
            account={account}
            isViewer={account.id === viewerId}
            onAction={onAction}
          />
        ))}
      </tbody>
    </table>
  );
}

function AccountRow({
  account,
  isViewer,
  onAction,
}: {
  account: AccountSummary;
  isViewer: boolean;
  onAction: OpenAccountDialog;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);

  function open(action: AccountAction | "edit") {
    onAction(account, action, triggerRef.current);
  }

  const notes = [
    account.jobTitle,
    account.role === "admin" && "Administrador",
    isViewer && "Tú",
  ].filter((note) => typeof note === "string");

  return (
    <tr className="border-t border-sidebar-border">
      <th scope="row" className="h-16 py-2.5 pr-4 font-normal">
        <div className="flex items-center gap-3">
          <MemberAvatar member={account} className="size-9 text-xs" />
          <div className="min-w-0">
            <p className="font-medium wrap-anywhere">{account.fullName}</p>
            <p className="flex flex-wrap text-[0.8125rem]/5 wrap-anywhere text-muted-foreground *:not-first:before:mx-1.5 *:not-first:before:content-['·']">
              {notes.map((note) => (
                <span key={note}>{note}</span>
              ))}
              {account.mustChangePassword && (
                <span className="text-status-pending">
                  Debe cambiar la contraseña
                </span>
              )}
            </p>
            <p className="text-[0.8125rem]/5 wrap-anywhere text-muted-foreground @2xl:hidden">
              {account.email}
            </p>
          </div>
        </div>
      </th>
      <td className="hidden pr-4 wrap-anywhere text-foreground/80 @2xl:table-cell">
        {account.email}
      </td>
      <td className="hidden pr-4 whitespace-nowrap text-foreground/80 @2xl:table-cell">
        {account.registeredOn}
      </td>
      <td className="w-8">
        {/* Nadie administra su propia cuenta: así siempre queda un admin. */}
        {!isViewer && (
          <ActionMenu
            label={`Acciones de ${account.fullName}`}
            align="end"
            triggerRef={triggerRef}
          >
            <ActionMenuItem onClick={() => open("edit")}>
              <PencilIcon aria-hidden />
              Editar
            </ActionMenuItem>
            {account.status === "active" ? (
              <>
                <ActionMenuItem onClick={() => open("resetPassword")}>
                  <KeyRoundIcon aria-hidden />
                  Contraseña temporal
                </ActionMenuItem>
                <ActionMenuItem isDestructive onClick={() => open("deactivate")}>
                  <UserRoundXIcon aria-hidden />
                  Desactivar
                </ActionMenuItem>
              </>
            ) : (
              <ActionMenuItem onClick={() => open("reactivate")}>
                <UserRoundCheckIcon aria-hidden />
                Volver a activar
              </ActionMenuItem>
            )}
          </ActionMenu>
        )}
      </td>
    </tr>
  );
}
