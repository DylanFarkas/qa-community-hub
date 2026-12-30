import { FileChip } from "@/features/attachments/components/file-chip";
import {
  attachmentPath,
  isImage,
  isViewable,
  type Attachment,
} from "@/features/attachments/files";

/** Las imágenes se ven en su sitio; lo demás se abre o se descarga. */
export function AttachmentList({ files }: { files: Attachment[] }) {
  if (files.length === 0) return null;

  return (
    <ul
      aria-label="Archivos adjuntos"
      className="mt-4 flex flex-col items-start gap-3"
    >
      {files.map((file) => (
        <li key={file.id} className="max-w-full">
          <a
            href={attachmentPath(file.id)}
            target={isViewable(file) ? "_blank" : undefined}
            rel="noopener"
            className="block rounded-xl transition-opacity outline-none hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            {isImage(file) ? (
              // next/image la pediría sin la sesión, y no podría verla.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={attachmentPath(file.id)}
                alt={`Imagen adjunta: ${file.name}`}
                loading="lazy"
                className="max-h-120 min-h-16 max-w-full rounded-xl bg-muted object-contain ring-1 ring-sidebar-border dark:brightness-90"
              />
            ) : (
              <FileChip file={file} />
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
