"use client";

import { PaperclipIcon } from "lucide-react";
import { useId, type ComponentProps } from "react";
import { FormField } from "@/components/form-field";
import { Input } from "@/components/ui/input";
import { ChosenFiles } from "@/features/attachments/components/chosen-files";
import type { useAttachments } from "@/features/attachments/components/use-attachments";
import { ACCEPTED_EXTENSIONS, MAX_FILES } from "@/features/attachments/files";

type AttachmentsProps = {
  attachments: ReturnType<typeof useAttachments>;
  disabled: boolean;
};

const HELP = `Hasta ${MAX_FILES}, de 10 MB cada uno: imágenes, PDF, Word, Excel, PowerPoint, texto, CSV, JSON o ZIP. También puedes pegar una captura.`;

function fileInputProps({
  attachments,
  disabled,
}: AttachmentsProps): ComponentProps<"input"> {
  return {
    type: "file",
    multiple: true,
    accept: ACCEPTED_EXTENSIONS,
    disabled,
    onChange: ({ currentTarget }) => {
      attachments.add([...(currentTarget.files ?? [])]);
      // Permite volver a elegir un archivo que se quitó.
      currentTarget.value = "";
    },
  };
}

export function AttachmentsField(props: AttachmentsProps) {
  return (
    <div className="flex flex-col gap-2">
      <FormField
        label="Archivos (opcional)"
        description={HELP}
        error={props.attachments.error}
      >
        {(control) => <Input {...control} {...fileInputProps(props)} />}
      </FormField>
      <ChosenFiles {...props} />
    </div>
  );
}

/** Solo el icono. Los archivos elegidos y el error se muestran aparte. */
export function AttachmentsButton(props: AttachmentsProps) {
  const helpId = useId();

  return (
    <label
      title={HELP}
      className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:pointer-events-none has-disabled:opacity-50"
    >
      <PaperclipIcon aria-hidden className="size-[18px] stroke-[1.75]" />
      <input
        {...fileInputProps(props)}
        aria-label="Adjuntar archivos"
        aria-describedby={helpId}
        className="sr-only"
      />
      <span id={helpId} hidden>
        {HELP}
      </span>
    </label>
  );
}
