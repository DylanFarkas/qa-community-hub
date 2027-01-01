import { Button } from "@/components/ui/button";
import type { OpenAccountDialog } from "@/features/accounts/components/account-manager";
import type { AccountSummary } from "@/features/accounts/queries";
import { MemberAvatar } from "@/features/members/components/member-avatar";

/** Quienes se registraron y esperan que los dejen entrar. */
export function PendingAccounts({
  accounts,
  onAction,
}: {
  accounts: AccountSummary[];
  onAction: OpenAccountDialog;
}) {
  if (accounts.length === 0) return null;
  return (
    <section
      aria-labelledby="pending-accounts"
      className="mt-8 rounded-[14px] px-4 pt-4 pb-1 ring-1 ring-border ring-inset @2xl:px-5 @2xl:pt-5 @2xl:pb-2"
    >
      <h2 id="pending-accounts" className="font-semibold">
        Por aprobar
      </h2>
      <p className="text-[0.8125rem]/5 text-pretty text-muted-foreground">
        Confirma por Teams que el correo es de esa persona. La aplicación no lo
        verifica
      </p>
      <ul className="mt-2 divide-y divide-sidebar-border">
        {accounts.map((account) => (
          <li
            key={account.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-3 py-3 @2xl:min-h-17 @2xl:flex-nowrap"
          >
            <MemberAvatar member={account} className="size-9 text-xs" />
            <div className="min-w-0 flex-1 text-sm/5">
              <p className="font-medium wrap-anywhere">{account.fullName}</p>
              <p className="text-[0.8125rem]/5 wrap-anywhere text-muted-foreground">
                {account.email}
              </p>
            </div>
            <p className="shrink-0 text-[0.8125rem] text-muted-foreground @2xl:mr-3">
              <span className="sr-only">Se registró el </span>
              {account.registeredOn}
            </p>
            <div className="flex w-full gap-2 pl-12 @2xl:w-auto @2xl:pl-0">
              <Button
                onClick={(event) =>
                  onAction(account, "approve", event.currentTarget)
                }
              >
                Activar
                <span className="sr-only"> ({account.fullName})</span>
              </Button>
              <Button
                variant="outline"
                onClick={(event) =>
                  onAction(account, "reject", event.currentTarget)
                }
              >
                Rechazar
                <span className="sr-only"> ({account.fullName})</span>
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
