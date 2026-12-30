"use client";

import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { useAttachments } from "@/features/attachments/components/use-attachments";
import { formatFileSize } from "@/features/attachments/files";

type ChosenFilesProps = {
  attachments: ReturnType<typeof useAttachments>;
  disabled: boolean;
};

/** Archivos que se van a adjuntar, para poder quitarlos. */
export function ChosenFiles({
  attachments: { files, remove },
  disabled,
}: ChosenFilesProps) {
  if (files.length === 0) return null;

  return (
    <ul aria-label="Archivos elegidos" className="flex flex-wrap gap-2">
      {files.map(({ key, name, size }) => (
        <li
          key={key}
          className="flex h-8 max-w-full items-center gap-2 rounded-lg bg-muted pr-0.5 pl-2.5 text-[13px]"
        >
          <span className="min-w-0 truncate">{name}</span>
          <span className="shrink-0 text-muted-foreground">
            {formatFileSize(size)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Quitar ${name}`}
            disabled={disabled}
            onClick={() => remove(key)}
          >
            <XIcon aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  );
}
