import { toast } from "sonner";

/**
 * Avisos de la aplicación, en la pastilla de abajo (ver Notices). Hay uno a la
 * vez: el nuevo reemplaza al anterior.
 *
 * Son para lo que se hace con un botón. Lo que esté mal en un formulario se
 * dice junto a su campo.
 */
export const notify = {
  /** Se va solo. */
  success(message: string) {
    toast.dismiss();
    toast.success(message);
  },
  /** Se queda hasta que la persona lo cierre o lo vuelva a intentar. */
  error(
    message = "No se pudo completar la acción. Inténtalo de nuevo",
  ) {
    toast.dismiss();
    toast.error(message, { duration: Infinity });
  },
  /** Quita el que haya, por ejemplo al reintentar. */
  clear() {
    toast.dismiss();
  },
};
