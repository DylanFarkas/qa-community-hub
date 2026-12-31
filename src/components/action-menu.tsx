"use client";

import { Menu } from "@base-ui/react/menu";
import { EllipsisIcon } from "lucide-react";
import { useRef, type ComponentProps, type ReactNode, type Ref } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ActionMenuProps = {
  label: string;
  /** Identificador de lo que describe a qué se refiere. */
  describedBy?: string;
  align?: "start" | "end";
  /** El botón, para devolverle el foco. */
  triggerRef: Ref<HTMLButtonElement>;
  children: ReactNode;
};

/** Botón de tres puntos con lo que se hace pocas veces. */
export function ActionMenu({
  label,
  describedBy,
  align = "start",
  triggerRef,
  children,
}: ActionMenuProps) {
  /** El menú se abre junto a su botón, dentro del contenido de la página. */
  const portalRef = useRef<HTMLSpanElement>(null);

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          ref={triggerRef}
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={label}
              aria-describedby={describedBy}
              className="text-muted-foreground"
            />
          }
        >
          <EllipsisIcon aria-hidden />
        </Menu.Trigger>
        <Menu.Portal container={portalRef}>
          <Menu.Positioner
            align={align}
            sideOffset={4}
            collisionPadding={16}
            className="z-40"
          >
            <Menu.Popup className="min-w-48 rounded-[14px] bg-popover p-1.5 text-sm whitespace-nowrap shadow-xl ring-1 ring-sidebar-border transition-[opacity,translate] duration-150 ease-out outline-none data-ending-style:opacity-0 data-starting-style:-translate-y-1.5 data-starting-style:opacity-0">
              {children}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <span ref={portalRef} className="absolute" />
    </>
  );
}

export function ActionMenuItem({
  isDestructive = false,
  className,
  ...props
}: ComponentProps<typeof Menu.Item> & { isDestructive?: boolean }) {
  return (
    <Menu.Item
      className={cn(
        "flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 outline-none select-none [&>svg]:size-[18px] [&>svg]:stroke-[1.75]",
        isDestructive
          ? "text-destructive data-highlighted:bg-destructive/10"
          : "data-highlighted:bg-muted [&>svg]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}
