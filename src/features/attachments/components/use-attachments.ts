"use client";

import { useState, type ClipboardEvent } from "react";
import { compressImage } from "@/features/attachments/compress-image";
import {
  cleanFileName,
  isImage,
  MAX_FILE_SIZE,
  MAX_FILES,
  mimeTypeOf,
  type Attachment,
  type FileReference,
} from "@/features/attachments/files";
import type { ActionResult } from "@/lib/action-result";

export type SelectedFile = {
  key: string;
  name: string;
  size: number;
  /** Falta si ya hacía parte de la publicación o del mensaje. */
  file?: File;
  /** Su lugar en el almacenamiento, cuando ya se subió. */
  path?: string;
  /** Solo de los que ya se guardaron. */
  id?: number;
};

/** Archivos de un formulario. Se suben al enviarlo, no al elegirlos. */
export function useAttachments(saved: Attachment[] = []) {
  const [files, setFiles] = useState<SelectedFile[]>(() =>
    saved.map(({ id, path, name, size }) => ({ key: path, id, path, name, size })),
  );
  const [error, setError] = useState<string>();

  function add(chosen: File[]) {
    setError(undefined);
    if (files.length + chosen.length > MAX_FILES) {
      setError(`Adjunta ${MAX_FILES} archivos como máximo.`);
      return;
    }
    const valid: SelectedFile[] = [];
    for (const file of chosen) {
      const name = cleanFileName(file.name);
      const mimeType = mimeTypeOf(name);
      if (!mimeType) {
        setError(`"${name}" no es de un tipo permitido.`);
      } else if (file.size === 0) {
        setError(`"${name}" está vacío.`);
      } else if (file.size > MAX_FILE_SIZE && !isImage({ mimeType })) {
        setError(`"${name}" pesa más de 10 MB.`);
      } else {
        valid.push({ key: crypto.randomUUID(), name, size: file.size, file });
      }
    }
    setFiles([...files, ...valid]);
  }

  function remove(key: string) {
    setError(undefined);
    setFiles(files.filter((file) => file.key !== key));
  }

  function reset() {
    setError(undefined);
    setFiles([]);
  }

  /** Adjunta una captura pegada. Si también hay texto, se pega el texto. */
  function onPaste(event: ClipboardEvent) {
    const { files: pasted, types } = event.clipboardData;
    if (pasted.length === 0 || types.includes("text/plain")) return;
    event.preventDefault();
    add([...pasted]);
  }

  /** Sube lo que falte. Null si algo falló; el motivo queda en `error`. */
  async function upload(): Promise<FileReference[] | null> {
    setError(undefined);
    const results = await Promise.all(files.map(uploadIfNeeded));
    // Si algo falla, al reintentar no se sube otra vez lo que ya se subió.
    setFiles(
      files.map((file, index) => {
        const result = results[index];
        return result.ok ? { ...file, ...result.data } : file;
      }),
    );

    const references: FileReference[] = [];
    for (const result of results) {
      if (!result.ok) {
        setError(result.message);
        return null;
      }
      references.push(result.data);
    }
    return references;
  }

  return { files, error, add, remove, reset, onPaste, upload };
}

async function uploadIfNeeded({
  path: uploadedPath,
  name: chosenName,
  file: original,
}: SelectedFile): Promise<ActionResult<FileReference>> {
  if (uploadedPath !== undefined) {
    return { ok: true, data: { path: uploadedPath, name: chosenName } };
  }
  const file = await compressImage(original!);
  const name = file === original ? chosenName : file.name;
  if (file.size > MAX_FILE_SIZE) {
    return { ok: false, message: `"${name}" pesa más de 10 MB.` };
  }

  // Se carga solo al subir: casi nunca hace falta para leer o escribir.
  const path = await import("@/lib/storage-browser")
    .then(({ uploadFile }) => uploadFile(file, mimeTypeOf(name) ?? ""))
    .catch(() => null);
  return path
    ? { ok: true, data: { path, name } }
    : {
        ok: false,
        message: `No se pudo subir "${name}". Revisa tu conexión e inténtalo de nuevo; si sigue fallando, puede que no quede espacio: avisa a un administrador.`,
      };
}
