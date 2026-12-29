import { cleanFileName } from "@/features/attachments/files";

const MAX_SIDE = 1600;
const QUALITY = 0.85;

/**
 * Reduce una imagen y la convierte a WebP en el navegador, antes de subirla.
 * De paso quita los datos ocultos de las fotos, como la ubicación. Si no se
 * puede o no ahorra espacio, devuelve el archivo original.
 */
export async function compressImage(file: File): Promise<File> {
  // Un GIF perdería la animación.
  if (!/\.(png|jpe?g|webp)$/i.test(file.name)) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas
      .getContext("2d")
      ?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", QUALITY),
    );
    // Safari no sabe crear WebP y devuelve un PNG.
    if (!blob || blob.size >= file.size) return file;
    const extension = blob.type === "image/webp" ? ".webp" : ".png";
    return new File(
      [blob],
      cleanFileName(file.name.replace(/\.[a-z]+$/i, extension)),
    );
  } catch {
    return file;
  }
}
