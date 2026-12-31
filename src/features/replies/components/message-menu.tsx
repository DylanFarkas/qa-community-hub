"use client";

import { PencilIcon, Trash2Icon } from "lucide-react";
import { useRef, useState } from "react";
import { ActionMenu, ActionMenuItem } from "@/components/action-menu";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { moderateReply } from "@/features/moderation/actions";
import { ModerateDialog } from "@/features/moderation/components/moderate-dialog";
import { deleteReply } from "@/features/replies/actions";
import { messageElementId } from "@/features/replies/message-id";

type MessageMenuProps = {
  id: number;
  authorName: string;
  /** Lo escribió quien lo está viendo; si no, es administrador. */
  isOwn: boolean;
  onEdit: () => void;
  /** Se ejecuta en una transición, cuando ya se eliminó o se retiró. */
  onRemoved: () => void;
};

/** Lo que se hace pocas veces con un mensaje: editarlo, eliminarlo o retirarlo. */
export function MessageMenu({
  id,
  authorName,
  isOwn,
  onEdit,
  onRemoved,
}: MessageMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const dialog = {
    isOpen: isConfirming,
    onOpenChange: setIsConfirming,
    finalFocus: triggerRef,
    description:
      "Se borrarán el texto y los archivos, y en el hilo quedará un aviso. No se puede deshacer.",
  };

  return (
    <>
      <ActionMenu
        label="Más acciones"
        describedBy={messageElementId(id)}
        triggerRef={triggerRef}
      >
        {isOwn && (
          <ActionMenuItem onClick={onEdit}>
            <PencilIcon aria-hidden />
            Editar
          </ActionMenuItem>
        )}
        <ActionMenuItem isDestructive onClick={() => setIsConfirming(true)}>
          <Trash2Icon aria-hidden />
          {isOwn ? "Eliminar" : "Retirar"}
        </ActionMenuItem>
      </ActionMenu>
      {isOwn ? (
        <ConfirmDeleteDialog
          {...dialog}
          title="¿Eliminar este mensaje?"
          action={() => deleteReply(id)}
          onDeleted={onRemoved}
        />
      ) : (
        <ModerateDialog
          {...dialog}
          title={`¿Retirar este mensaje de ${authorName}?`}
          action={(values) => moderateReply(id, values)}
          onDone={onRemoved}
        />
      )}
    </>
  );
}
