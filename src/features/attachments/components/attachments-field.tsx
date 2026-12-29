"use client";

import { PaperclipIcon, XIcon } from "lucide-react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { useAttachments } from "@/features/attachments/components/use-attachments";
import {
  ACCEPTED_EXTENSIONS,
  formatFileSize,
  MAX_FILES,
} from "@/features/attachments/files";

type AttachmentsFieldProps = {
  attachments: ReturnType<typeof useAttachments>;
  disabled: boolean;
};

export function AttachmentsField({
  attachments: { files, error, add, remove },
  disabled,
}: AttachmentsFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <FormField
        label="Archivos (opcional)"
        description={`Hasta ${MAX_FILES}, de 10 MB cada uno: imágenes, PDF, Word, Excel, PowerPoint, texto, CSV, JSON o ZIP. También puedes pegar una captura.`}
        error={error}
      >
        {(control) => (
          <Input
            {...control}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS}
            disabled={disabled}
            onChange={({ currentTarget }) => {
              add([...(currentTarget.files ?? [])]);
              // Permite volver a elegir un archivo que se quitó.
              currentTarget.value = "";
            }}
          />
        )}
      </FormField>
      {files.length > 0 && (
        <ul aria-label="Archivos elegidos" className="flex flex-col gap-1">
          {files.map(({ key, name, size }) => (
            <li key={key} className="flex items-center gap-2 text-sm">
              <PaperclipIcon
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground"
              />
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
      )}
    </div>
  );
}
