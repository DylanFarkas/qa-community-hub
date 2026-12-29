"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";

/** Vuelve a consultar la cuenta; si ya está activa, la página lleva al inicio. */
export function RecheckButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      className="h-10 w-full"
      disabled={isPending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {isPending ? "Comprobando…" : "Comprobar de nuevo"}
    </Button>
  );
}
