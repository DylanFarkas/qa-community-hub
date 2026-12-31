import { FileTextIcon } from "lucide-react";
import { formatFileSize, type Attachment } from "@/features/attachments/files";

/** Nombre y tamaño de un archivo que no es una imagen. */
export function FileChip({
  file,
}: {
  file: Pick<Attachment, "name" | "size">;
}) {
  return (
    <span className="flex w-fit max-w-full items-center gap-3 rounded-xl bg-background py-2 pr-4 pl-2 text-[13px]/[18px] text-muted-foreground">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-card">
        <FileTextIcon aria-hidden className="size-[18px] stroke-[1.75]" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm/[18px] font-medium text-foreground">
          {file.name}
        </span>
        {formatFileSize(file.size)}
      </span>
    </span>
  );
}
