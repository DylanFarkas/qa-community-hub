"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Muestra la contraseña dentro del diálogo; al cerrarlo no se recupera. */
export function TemporaryPassword({
  name,
  password,
}: {
  name: string;
  password: string;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [copyMessage, setCopyMessage] = useState("");

  // El botón que tenía el foco desapareció al generar la contraseña.
  useEffect(() => inputRef.current?.select(), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopyMessage("Copiada.");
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
          Envíasela por un medio privado. No se volverá a mostrar.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>Contraseña temporal</Label>
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            id={id}
            readOnly
            value={password}
            className="font-mono"
            onFocus={(event) => event.currentTarget.select()}
          />
          <Button type="button" variant="outline" onClick={copy}>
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
