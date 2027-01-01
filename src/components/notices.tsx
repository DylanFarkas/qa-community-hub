"use client";

import { CircleAlertIcon, CircleCheckIcon, XIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { Toaster } from "sonner";

/**
 * Donde salen los avisos de `notify`: una pastilla abajo, centrada en la
 * pantalla y, en el móvil, sobre la barra del menú. En pantallas medianas
 * taparía el menú lateral: ahí se centra en el contenido. Sonner pone sus
 * estilos fuera de las capas de Tailwind; por eso varias clases llevan "!".
 */
export function Notices() {
  return (
    <Toaster
      position="bottom-center"
      customAriaLabel="Avisos (Alt + T)"
      closeButton
      expand
      duration={5000}
      mobileOffset={12}
      style={
        {
          "--width": "min(30rem, calc(100vw - 3rem))",
          fontFamily: "inherit",
        } as CSSProperties
      }
      className="bottom-8! max-md:bottom-22! md:max-lg:left-[calc(50%+8.375rem)]! md:max-lg:in-data-[sidebar=collapsed]:left-[calc(50%+2.375rem)]!"
      icons={{
        success: (
          <CircleCheckIcon
            aria-hidden
            // Los colores del otro tema, porque la pastilla va al contrario.
            className="size-[18px] stroke-[1.75] text-[oklch(0.8_0.13_150)] dark:text-[oklch(0.46_0.11_150)]"
          />
        ),
        error: (
          <CircleAlertIcon
            aria-hidden
            className="size-[18px] stroke-[1.75] text-[oklch(0.78_0.13_22)] dark:text-[oklch(0.505_0.213_27.5)]"
          />
        ),
        close: <XIcon aria-hidden className="size-4 stroke-[1.75]" />,
      }}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: "Cerrar",
        classNames: {
          toast:
            "inset-x-0 flex min-h-11 max-w-full items-center gap-2.5 rounded-[14px] bg-primary py-2 pr-2 pl-3.5 text-sm/5 font-medium text-primary-foreground shadow-[0_12px_32px_oklch(0.2_0.02_255/22%)] min-[601px]:mx-auto min-[601px]:w-fit focus-visible:outline-2! focus-visible:outline-offset-2 focus-visible:outline-ring! data-[swiping=false]:duration-220! data-[swiping=false]:ease-[cubic-bezier(0.22,1,0.36,1)]!",
          icon: "shrink-0",
          content: "min-w-0 flex-1 text-pretty",
          closeButton:
            "order-last grid size-7 shrink-0 place-items-center rounded-lg opacity-75 transition-[opacity,background-color] outline-none hover:bg-primary-foreground/15 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-current",
        },
      }}
    />
  );
}
