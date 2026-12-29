import { createClient } from "@/lib/supabase/client";

/**
 * Sube un archivo desde el navegador, directo al almacenamiento: por el
 * servidor de la app no caben 10 MB. Las reglas de acceso comprueban la cuenta
 * y el espacio disponible. Devuelve su ruta, o null si no se pudo.
 */
export async function uploadFile(
  file: File,
  contentType: string,
): Promise<string | null> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;

  const path = `${data.session.user.id}/${crypto.randomUUID()}`;
  // Se envían los datos sin nombre ni tipo: supabase-js usaría los del archivo.
  const { error } = await supabase.storage
    .from("attachments")
    .upload(path, await file.arrayBuffer(), { contentType });
  return error ? null : path;
}
