"use client";

import { useRef, useState, useTransition, type RefObject } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FieldError } from "@/components/ui/field";
import {
  createTemporaryPassword,
  setAccountStatus,
} from "@/features/accounts/actions";
import { TemporaryPassword } from "@/features/accounts/components/temporary-password";
import type { AccountSummary } from "@/features/accounts/queries";
import { submitAction } from "@/lib/submit-action";

export type AccountAction =
  | "approve"
  | "reject"
  | "deactivate"
  | "reactivate"
  | "resetPassword";

export type AccountRequest = { account: AccountSummary; action: AccountAction };

type Content = {
  title: string;
  description: string;
  confirm: string;
  done: string;
};

function contentFor({ account, action }: AccountRequest): Content {
  const name = account.fullName;
  switch (action) {
    case "approve":
      return {
        title: `¿Activar la cuenta de ${name}?`,
        description: `Confirma antes, por Teams u otro medio, que ${account.email} es de esa persona: la aplicación no verifica los correos. Podrá ver y publicar contenido.`,
        confirm: "Activar",
        done: `Activaste la cuenta de ${name}`,
      };
    case "reactivate":
      return {
        title: `¿Volver a activar la cuenta de ${name}?`,
        description: "Podrá entrar de nuevo con su correo y su contraseña.",
        confirm: "Activar",
        done: `Activaste la cuenta de ${name}`,
      };
    case "reject":
      return {
        title: `¿Rechazar la solicitud de ${name}?`,
        description:
          "No podrá entrar. La cuenta pasará a la lista de desactivadas, por si necesitas activarla después.",
        confirm: "Rechazar",
        done: `Rechazaste la solicitud de ${name}`,
      };
    case "deactivate":
      return {
        title: `¿Desactivar la cuenta de ${name}?`,
        description:
          "Perderá el acceso de inmediato. Lo que publicó se conserva.",
        confirm: "Desactivar",
        done: `Desactivaste la cuenta de ${name}`,
      };
    case "resetPassword":
      return {
        title: `¿Generar una contraseña temporal para ${name}?`,
        description:
          "Su contraseña actual dejará de funcionar y se cerrarán sus sesiones. Al ingresar tendrá que crear una nueva.",
        confirm: "Generar",
        done: "",
      };
  }
}

type AccountDialogProps = {
  request: AccountRequest;
  open: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
  /** Lo abrió, y recibe el foco si se cancela. */
  openerRef: RefObject<HTMLElement | null>;
  /** Recibe el foco al terminar, porque el botón que abrió ya no existe. */
  noticeRef: RefObject<HTMLElement | null>;
};

export function AccountDialog({
  request,
  open,
  onClose,
  onDone,
  openerRef,
  noticeRef,
}: AccountDialogProps) {
  const { account, action } = request;
  const content = contentFor(request);
  const [error, setError] = useState<string>();
  const [password, setPassword] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const isDone = useRef(false);

  function confirm() {
    startTransition(async () => {
      setError(undefined);
      if (action === "resetPassword") {
        const result = await submitAction(() =>
          createTemporaryPassword(account.id),
        );
        if (result.ok) setPassword(result.data.password);
        else setError(result.message ?? GENERIC_ERROR);
        return;
      }

      const status =
        action === "approve" || action === "reactivate" ? "active" : "inactive";
      const result = await submitAction(() =>
        setAccountStatus({ accountId: account.id, status }),
      );
      if (result.ok) {
        isDone.current = true;
        // En otra transición, para cerrar cuando la lista ya esté actualizada.
        startTransition(() => onDone(content.done));
      } else {
        setError(result.message ?? GENERIC_ERROR);
      }
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        // Con la contraseña a la vista, la página aún puede estarse
        // actualizando; eso no debe impedir cerrar.
        if (!nextOpen && (!isPending || password)) onClose();
      }}
    >
      <AlertDialogContent
        className="max-w-[calc(100%-2rem)]! sm:max-w-md!"
        finalFocus={() => (isDone.current ? noticeRef : openerRef).current}
      >
        {password ? (
          <TemporaryPassword name={account.fullName} password={password} />
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>{content.title}</AlertDialogTitle>
              <AlertDialogDescription>
                {content.description}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <FieldError>{error}</FieldError>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                variant={
                  action === "deactivate" || action === "reject"
                    ? "destructive"
                    : "default"
                }
                disabled={isPending}
                onClick={confirm}
              >
                {isPending ? "Un momento…" : content.confirm}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
