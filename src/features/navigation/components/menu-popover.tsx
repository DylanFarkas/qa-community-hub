"use client";

import { Popover } from "@base-ui/react/popover";
import { LogOutIcon } from "lucide-react";
import { useState, type ReactElement, type ReactNode } from "react";
import { SIGN_OUT_PATH } from "@/features/auth/paths";
import { ROW_CLASS } from "@/features/navigation/components/row";
import { ThemeSwitch } from "@/features/navigation/components/theme-switch";
import { cn } from "@/lib/utils";

type MenuPopoverProps = Pick<
  Popover.Positioner.Props,
  "side" | "align" | "sideOffset"
> & {
  title: string;
  /** Botón que lo abre. */
  trigger: ReactElement;
  /** Enlaces propios de cada menú; el tema y salir van siempre. */
  children: ReactNode;
  className?: string;
};

/** Menú con enlaces, el tema y cerrar sesión. */
export function MenuPopover({
  title,
  trigger,
  children,
  className,
  ...position
}: MenuPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger render={trigger} />
      <Popover.Portal>
        <Popover.Positioner
          collisionPadding={12}
          className="z-50"
          {...position}
        >
          <Popover.Popup
            className={cn(
              "rounded-[14px] bg-popover p-1.5 text-sm shadow-xl ring-1 ring-sidebar-border transition-[opacity,translate] duration-150 ease-out outline-none data-ending-style:opacity-0 data-starting-style:translate-y-1.5 data-starting-style:opacity-0",
              className,
            )}
            onClick={(event) => {
              // Al ir a otra página, el menú sigue en su sitio: hay que cerrarlo.
              if ((event.target as Element).closest("a")) setIsOpen(false);
            }}
          >
            <Popover.Title className="sr-only">{title}</Popover.Title>
            {children}
            <ThemeSwitch />
            <form action={SIGN_OUT_PATH} method="post">
              <button type="submit" className={ROW_CLASS}>
                <LogOutIcon aria-hidden />
                Cerrar sesión
              </button>
            </form>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
