import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "attachments";

/**
 * Dirección temporal de un archivo, si quien la pide puede verlo. Con
 * `downloadAs` el navegador lo descarga con ese nombre en lugar de abrirlo.
 */
export async function createFileUrl(
  path: string,
  seconds: number,
  downloadAs?: string,
): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, seconds, { download: downloadAs });
  return data?.signedUrl ?? null;
}

/**
 * Borra los archivos que ya no usa ninguna publicación ni mensaje. Se ejecuta
 * después de responder; si falla, los borrará el siguiente cambio.
 */
export async function removeUnusedFiles(): Promise<void> {
  const supabase = createAdminClient();
  const { data: paths, error } = await supabase.rpc("list_unused_files");
  if (error) {
    console.error("No se pudieron consultar los archivos sin uso", error);
    return;
  }
  if (paths.length === 0) return;
  const removed = await supabase.storage.from(BUCKET).remove(paths);
  if (removed.error) {
    console.error("No se pudieron borrar los archivos sin uso", removed.error);
  }
}
