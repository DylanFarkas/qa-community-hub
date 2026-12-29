"use client";

import { useState, useTransition } from "react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cropToSquare } from "@/features/attachments/compress-image";
import { setAvatar } from "@/features/members/actions";
import { submitAction } from "@/lib/submit-action";

/** Se guarda al elegir la imagen, sin otro botón. */
export function AvatarForm({ hasAvatar }: { hasAvatar: boolean }) {
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState("");
  const [isPending, startTransition] = useTransition();

  function save(photo: File | null) {
    setError(undefined);
    setStatus("");
    startTransition(async () => {
      const path = photo && (await uploadPhoto(photo));
      if (photo && !path) {
        setError("No se pudo usar esa imagen. Prueba con otra en JPG o PNG.");
        return;
      }
      const result = await submitAction(() => setAvatar(path));
      startTransition(() => {
        if (result.ok) {
          setStatus(photo ? "Fotografía guardada." : "Fotografía quitada.");
        } else {
          setError(
            result.message ?? "No se pudo guardar. Inténtalo de nuevo.",
          );
        }
      });
    });
  }

  return (
    <div className="flex max-w-sm flex-col gap-3">
      <FormField
        label="Tu fotografía (opcional)"
        description="La ve todo el equipo. Se recorta al centro, en cuadrado."
        error={error}
      >
        {(control) => (
          <Input
            {...control}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={isPending}
            onChange={({ currentTarget }) => {
              const photo = currentTarget.files?.[0];
              if (photo) save(photo);
              currentTarget.value = "";
            }}
          />
        )}
      </FormField>
      <div className="flex items-center gap-3">
        {hasAvatar && (
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => save(null)}
          >
            Quitar fotografía
          </Button>
        )}
        <p role="status" className="text-sm text-muted-foreground">
          {isPending ? "Guardando…" : status}
        </p>
      </div>
    </div>
  );
}

async function uploadPhoto(photo: File): Promise<string | null> {
  try {
    const image = await cropToSquare(photo);
    const { uploadFile } = await import("@/lib/storage-browser");
    return await uploadFile(image, image.type);
  } catch {
    return null;
  }
}
