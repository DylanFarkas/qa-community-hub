import { PaperclipIcon } from "lucide-react";
import {
  attachmentPath,
  formatFileSize,
  isImage,
  isViewable,
  type Attachment,
} from "@/features/attachments/files";

export function AttachmentList({ files }: { files: Attachment[] }) {
  if (files.length === 0) return null;

  return (
    <ul aria-label="Archivos adjuntos" className="flex flex-col gap-3">
      {files.map((file) => (
        <li key={file.id}>
          <a
            href={attachmentPath(file.id)}
            target={isViewable(file) ? "_blank" : undefined}
            rel="noopener"
            className="inline-flex max-w-full flex-col gap-1 rounded-lg text-sm underline-offset-3 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {isImage(file) && (
              // next/image la pediría sin la sesión, y no podría verla.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={attachmentPath(file.id)}
                alt=""
                loading="lazy"
                className="max-h-96 min-h-16 max-w-full self-start rounded-lg border object-contain"
              />
            )}
            <span className="flex max-w-full items-center gap-1.5">
              <PaperclipIcon
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground"
              />
              <span className="min-w-0 break-words">{file.name}</span>
              <span className="shrink-0 text-muted-foreground">
                {formatFileSize(file.size)}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
