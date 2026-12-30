"use client";

import { Menu } from "@base-ui/react/menu";
import { EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useRef, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { Button } from "@/components/ui/button";
import { moderateReply } from "@/features/moderation/actions";
import { ModerateDialog } from "@/features/moderation/components/moderate-dialog";
import { deleteReply } from "@/features/replies/actions";
import { messageElementId } from "@/features/replies/message-id";
import { cn } from "@/lib/utils";

const ITEM_CLASS =
  "flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 outline-none select-none data-highlighted:bg-muted [&>svg]:size-[18px] [&>svg]:stroke-[1.75]";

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
  /** El menú se abre junto a su botón, dentro del contenido de la página. */
  const portalRef = useRef<HTMLSpanElement>(null);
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
      <Menu.Root>
        <Menu.Trigger
          ref={triggerRef}
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Más acciones"
              aria-describedby={messageElementId(id)}
              className="text-muted-foreground"
            />
          }
        >
          <EllipsisIcon aria-hidden />
        </Menu.Trigger>
        <Menu.Portal container={portalRef}>
          <Menu.Positioner
            align="start"
            sideOffset={4}
            collisionPadding={16}
            className="z-40"
          >
            <Menu.Popup className="w-48 rounded-[14px] bg-popover p-1.5 text-sm shadow-xl ring-1 ring-sidebar-border transition-[opacity,translate] duration-150 ease-out outline-none data-ending-style:opacity-0 data-starting-style:-translate-y-1.5 data-starting-style:opacity-0">
              {isOwn && (
                <Menu.Item onClick={onEdit} className={ITEM_CLASS}>
                  <PencilIcon aria-hidden className="text-muted-foreground" />
                  Editar
                </Menu.Item>
              )}
              <Menu.Item
                onClick={() => setIsConfirming(true)}
                className={cn(
                  ITEM_CLASS,
                  "text-destructive data-highlighted:bg-destructive/10",
                )}
              >
                <Trash2Icon aria-hidden />
                {isOwn ? "Eliminar" : "Retirar"}
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <span ref={portalRef} className="absolute" />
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
