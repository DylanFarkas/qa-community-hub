"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

/** Vuelve a consultar la cuenta; si ya está activa, la página lleva al inicio. */
export function RecheckButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [hasChecked, setHasChecked] = useState(false);

  return (
    <>
      <Button
        className="h-11 w-full rounded-full text-[15px]"
        disabled={isPending}
        onClick={() => {
          setHasChecked(true);
          startTransition(() => router.refresh());
        }}
      >
        {isPending ? "Comprobando…" : "Comprobar de nuevo"}
      </Button>
      <p
        role="status"
        className="order-last text-center text-[13px]/5 text-muted-foreground"
      >
        {hasChecked && !isPending ? "Todavía no la han aprobado" : ""}
      </p>
    </>
  );
}
