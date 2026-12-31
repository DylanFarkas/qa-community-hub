import { z } from "@/lib/zod";

export const MAX_FILES = 5;
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Los mismos tipos que admite el bucket. Se decide por la extensión: el
// navegador no reconoce algunos, o les da otro nombre según el sistema.
const MIME_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
  txt: "text/plain",
  log: "text/plain",
  csv: "text/csv",
  json: "application/json",
  zip: "application/zip",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

/** Para el atributo `accept` de un campo de archivos. */
export const ACCEPTED_EXTENSIONS = Object.keys(MIME_TYPES)
  .map((extension) => `.${extension}`)
  .join();

export type Attachment = {
  id: number;
  /** Lugar en el almacenamiento. */
  path: string;
  name: string;
  mimeType: string;
  size: number;
};

/** Un archivo ya subido, como se envía al guardar. */
export type FileReference = Pick<Attachment, "path" | "name">;

/** "<cuenta>/<archivo>", como se guardan todos. */
export const STORAGE_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}$/;

export const fileReferencesSchema = z
  .array(
    z.object({
      path: z.string().regex(STORAGE_PATH),
      name: z.string().min(1).max(150),
    }),
  )
  .max(MAX_FILES, `Adjunta ${MAX_FILES} archivos como máximo.`);

/** Null si no se admite ese tipo de archivo. */
export function mimeTypeOf(name: string): string | null {
  const extension = /\.([a-z]+)$/i.exec(name)?.[1].toLowerCase() ?? "";
  return Object.hasOwn(MIME_TYPES, extension) ? MIME_TYPES[extension] : null;
}

/** Se decide por el nombre, para lo que todavía no se ha guardado. */
export function isImageName(name: string): boolean {
  return isImage({ mimeType: mimeTypeOf(name) ?? "" });
}

export function isImage({ mimeType }: Pick<Attachment, "mimeType">): boolean {
  return mimeType.startsWith("image/");
}

/** El navegador puede mostrarlo; lo demás se descarga. */
export function isViewable(file: Pick<Attachment, "mimeType">): boolean {
  return isImage(file) || file.mimeType === "application/pdf";
}

const MAX_NAME_LENGTH = 150;

/** Nombre sin caracteres invisibles y con largo limitado, con su extensión. */
export function cleanFileName(name: string): string {
  const clean = name
    .normalize("NFC")
    .replace(/[\p{Cc}\u200B\u202A-\u202E\u2060-\u2069\uFEFF]/gu, "")
    .trim();
  const characters = [...clean];
  if (characters.length <= MAX_NAME_LENGTH) return clean;
  const extension = /\.[a-z]+$/i.exec(clean)?.[0] ?? "";
  return (
    characters.slice(0, MAX_NAME_LENGTH - extension.length).join("") + extension
  );
}

const sizeFormat = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

/** "340 KB", "2,5 MB" */
export function formatFileSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${sizeFormat.format(Math.ceil(bytes / 1024))} KB`
    : `${sizeFormat.format(bytes / 1024 / 1024)} MB`;
}

/** Comprueba los permisos cada vez que se abre. */
export function attachmentPath(id: number): string {
  return `/files/${id}`;
}

type AttachmentRow = Omit<Attachment, "mimeType"> & { mime_type: string };

export const ATTACHMENT_COLUMNS =
  "attachments (id, path, name, mime_type, size)" as const;

/** En el orden en que se adjuntaron. */
export function toAttachments(rows: AttachmentRow[]): Attachment[] {
  return rows
    .map(({ mime_type, ...file }) => ({ ...file, mimeType: mime_type }))
    .sort((a, b) => a.id - b.id);
}
