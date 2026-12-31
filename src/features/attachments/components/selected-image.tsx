"use client";

import { useCallback } from "react";
import type { SelectedFile } from "@/features/attachments/components/use-attachments";
import { attachmentPath } from "@/features/attachments/files";

/** Una imagen que se va a adjuntar, antes de subirla, o que ya se guardó. */
export function SelectedImage({
  selected: { file, id },
  alt,
  className,
}: {
  selected: SelectedFile;
  alt: string;
  className: string;
}) {
  const show = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image || !file) return;
      const url = URL.createObjectURL(file);
      image.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );

  return (
    // next/image no puede leerla: está en el navegador o necesita la sesión.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={show}
      src={id === undefined ? undefined : attachmentPath(id)}
      alt={alt}
      className={className}
    />
  );
}
