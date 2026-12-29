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
    const { width, height } = bitmap;
    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
    const blob = await draw(
      bitmap,
      { x: 0, y: 0, width, height },
      { width: width * scale, height: height * scale },
    );
    if (blob.size >= file.size) return file;
    const extension = blob.type === "image/webp" ? ".webp" : ".png";
    return new File(
      [blob],
      cleanFileName(file.name.replace(/\.[a-z]+$/i, extension)),
    );
  } catch {
    return file;
  }
}

const PHOTO_SIDE = 256;

/** Recorta el centro de una imagen, para una fotografía de perfil. */
export async function cropToSquare(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  return draw(
    bitmap,
    {
      x: (bitmap.width - side) / 2,
      y: (bitmap.height - side) / 2,
      width: side,
      height: side,
    },
    { width: PHOTO_SIDE, height: PHOTO_SIDE },
  );
}

type Size = { width: number; height: number };

/** WebP, o PNG en Safari, que no sabe crear WebP. */
async function draw(
  bitmap: ImageBitmap,
  from: Size & { x: number; y: number },
  to: Size,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(to.width));
  canvas.height = Math.max(1, Math.round(to.height));
  canvas
    .getContext("2d")
    ?.drawImage(
      bitmap,
      from.x,
      from.y,
      from.width,
      from.height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  bitmap.close();

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("No se pudo convertir")),
      "image/webp",
      QUALITY,
    ),
  );
}
