import type { ActionResult } from "@/lib/action-result";

/**
 * Llama a una Server Action desde un formulario. Si la petición no llega al
 * servidor, devuelve un error que se puede mostrar en lugar de lanzarlo.
 */
export async function submitAction<T>(
  action: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await action();
  } catch {
    return {
      ok: false,
      message:
        "No se pudo conectar. Revisa tu internet, recarga la página e inténtalo de nuevo.",
    };
  }
}
