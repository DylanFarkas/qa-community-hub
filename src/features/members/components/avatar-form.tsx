"use client";

import { Menu } from "@base-ui/react/menu";
import { CameraIcon, Trash2Icon } from "lucide-react";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { SavedStatus } from "@/components/saved-status";
import { cropToSquare } from "@/features/attachments/compress-image";
import { setAvatar } from "@/features/members/actions";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { avatarUrl } from "@/features/members/paths";
import type { ActionResult } from "@/lib/action-result";
import { submitAction } from "@/lib/submit-action";
import { cn } from "@/lib/utils";

const ITEM_CLASS =
  "flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 outline-none select-none data-disabled:opacity-50 data-highlighted:bg-muted [&>svg]:size-[18px] [&>svg]:stroke-[1.75] [&>svg]:text-muted-foreground";

type AvatarFormProps = {
  member: { fullName: string; avatarPath: string | null };
  /** Tamaño, con clases de Tailwind. */
  className: string;
};

/**
 * La fotografía propia, que se toca para cambiarla. Se guarda al elegir la
 * imagen, sin otro botón. Va en una cuadrícula: el aviso ocupa la última fila.
 */
export function AvatarForm({ member, className }: AvatarFormProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  /** El menú se abre junto a su botón, dentro del contenido de la página. */
  const portalRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [isPending, startTransition] = useTransition();
  /** La imagen elegida, mientras se guarda. */
  const [preview, setPreview] = useOptimistic<string | null>(null);

  function save(photo: File | null) {
    setError("");
    setStatus("");
    startTransition(async () => {
      const previewUrl = photo && URL.createObjectURL(photo);
      setPreview(previewUrl);
      const result = await savePhoto(photo);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      startTransition(() => {
        if (result.ok) {
          setStatus(photo ? "Fotografía guardada" : "Fotografía quitada");
        } else {
          setError(result.message ?? "No se pudo guardar. Inténtalo de nuevo.");
        }
      });
    });
  }

  return (
    <>
      <div ref={portalRef} className="relative">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt=""
            className={cn("rounded-full bg-muted object-cover", className)}
          />
        ) : (
          <MemberAvatar member={member} className={className} />
        )}
        <Menu.Root>
          <Menu.Trigger
            aria-label="Tu fotografía: cambiar o quitar"
            className="group absolute inset-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            <span className="absolute -right-0.5 -bottom-0.5 grid size-8 place-items-center rounded-full bg-card text-foreground/80 ring-1 ring-border transition-colors group-hover:bg-muted group-hover:text-foreground group-data-popup-open:bg-muted">
              <CameraIcon aria-hidden className="size-4 stroke-[1.75]" />
            </span>
          </Menu.Trigger>
          <Menu.Portal container={portalRef}>
            <Menu.Positioner
              align="start"
              sideOffset={8}
              collisionPadding={16}
              className="z-40"
            >
              <Menu.Popup className="w-60 rounded-[14px] bg-popover p-1.5 text-sm shadow-xl ring-1 ring-sidebar-border transition-[opacity,translate] duration-150 ease-out outline-none data-ending-style:opacity-0 data-starting-style:-translate-y-1.5 data-starting-style:opacity-0">
                <Menu.Item
                  disabled={isPending}
                  onClick={() => inputRef.current?.click()}
                  className={ITEM_CLASS}
                >
                  <CameraIcon aria-hidden />
                  {member.avatarPath ? "Cambiar fotografía" : "Subir fotografía"}
                </Menu.Item>
                {member.avatarPath && (
                  <Menu.Item
                    disabled={isPending}
                    onClick={() => save(null)}
                    className={ITEM_CLASS}
                  >
                    <Trash2Icon aria-hidden />
                    Quitar fotografía
                  </Menu.Item>
                )}
                <p className="px-2.5 py-2 text-[13px]/[18px] text-muted-foreground">
                  La ve todo el equipo. Se recorta al centro
                </p>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={({ currentTarget }) => {
            const photo = currentTarget.files?.[0];
            if (photo) save(photo);
            // Permite volver a elegir la misma.
            currentTarget.value = "";
          }}
        />
      </div>
      <div className="order-last col-span-full text-[13px]/5 *:mt-3">
        {isPending && <p className="text-muted-foreground">Guardando…</p>}
        <SavedStatus>{status}</SavedStatus>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </div>
    </>
  );
}

/** Con null, quita la que haya. */
async function savePhoto(photo: File | null): Promise<ActionResult> {
  const path = photo && (await uploadPhoto(photo));
  if (photo && !path) {
    return {
      ok: false,
      message: "No se pudo usar esa imagen. Prueba con otra en JPG o PNG.",
    };
  }
  const result = await submitAction(() => setAvatar(path));
  if (result.ok && path) await loadImage(avatarUrl(path));
  return result;
}

/** Espera a que se pueda mostrar, para no dejar un hueco al cambiarla. */
async function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  // Si falla, la página lo intenta de nuevo.
  await image.decode().catch(() => {});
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
