"use client";

import { FileTextIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectedImage } from "@/features/attachments/components/selected-image";
import type { useAttachments } from "@/features/attachments/components/use-attachments";
import { formatFileSize, isImageName } from "@/features/attachments/files";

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
      {files.map((selected) => (
        <li
          key={selected.key}
          className="flex h-13 max-w-full items-center gap-2.5 rounded-xl bg-muted p-1.5 text-[0.8125rem]/[1.125rem]"
        >
          <span className="grid h-10 w-14 shrink-0 place-items-center overflow-hidden rounded-md bg-card text-muted-foreground">
            {isImageName(selected.name) ? (
              <SelectedImage
                selected={selected}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              <FileTextIcon
                aria-hidden
                className="size-4.5 stroke-[1.75]"
              />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium">{selected.name}</span>
            <span className="block text-xs/4 text-muted-foreground">
              {formatFileSize(selected.size)}
            </span>
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
            aria-label={`Quitar ${selected.name}`}
            disabled={disabled}
            onClick={() => remove(selected.key)}
          >
            <XIcon aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  );
}
