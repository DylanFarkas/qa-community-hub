import "server-only";
import { NextResponse } from "next/server";
import { createFileUrl } from "@/lib/storage";

const URL_SECONDS = 600;

/**
 * Envía a la dirección temporal de un archivo, si quien lo pide puede verlo.
 * Con `downloadAs` se descarga con ese nombre en lugar de abrirse.
 */
export async function redirectToFile(path: string, downloadAs?: string) {
  const url = await createFileUrl(path, URL_SECONDS, downloadAs);
  if (!url) return fileNotFound();

  const response = NextResponse.redirect(url);
  // Al volver a una página, las imágenes no se descargan de nuevo.
  response.headers.set("Cache-Control", `private, max-age=${URL_SECONDS / 2}`);
  return response;
}

export function fileNotFound() {
  return new NextResponse("El archivo no existe o no puedes verlo.", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
}
