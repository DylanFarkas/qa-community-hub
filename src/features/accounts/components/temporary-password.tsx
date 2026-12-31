"use client";

import { CopyIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** Muestra la contraseña dentro del diálogo; al cerrarlo no se recupera. */
export function TemporaryPassword({
  name,
  password,
}: {
  name: string;
  password: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [copyMessage, setCopyMessage] = useState("");

  // El botón que tenía el foco desapareció al generar la contraseña.
  useEffect(() => inputRef.current?.select(), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopyMessage("Copiada");
    } catch {
      inputRef.current?.select();
      setCopyMessage("No se pudo copiar. Selecciónala y cópiala a mano.");
    }
  }

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Contraseña temporal de {name}</AlertDialogTitle>
        <AlertDialogDescription>
          Envíasela por un medio privado. No se volverá a mostrar
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-background p-3 pl-4">
          <input
            ref={inputRef}
            aria-label="Contraseña temporal"
            readOnly
            value={password}
            size={14}
            className="h-9 min-w-0 flex-1 rounded-md bg-transparent font-mono text-xl font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onFocus={(event) => event.currentTarget.select()}
          />
          <Button type="button" variant="outline" size="lg" onClick={copy}>
            <CopyIcon aria-hidden />
            Copiar
          </Button>
        </div>
        <p role="status" className="min-h-5 text-sm text-muted-foreground">
          {copyMessage}
        </p>
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel variant="default">Listo</AlertDialogCancel>
      </AlertDialogFooter>
    </>
  );
}
