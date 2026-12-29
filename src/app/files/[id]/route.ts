import { NextResponse, type NextRequest } from "next/server";
import { isViewable } from "@/features/attachments/files";
import { parsePostId } from "@/features/posts/paths";
import { createFileUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

const URL_SECONDS = 600;

/** Abre un adjunto. Las reglas de acceso deciden si quien lo pide puede verlo. */
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/files/[id]">,
) {
  const id = parsePostId((await params).id);
  if (!id) return notFound();

  const supabase = await createClient();
  const { data: file } = await supabase
    .from("attachments")
    .select("path, name, mime_type")
    .eq("id", id)
    .maybeSingle();
  if (!file) return notFound();

  const url = await createFileUrl(
    file.path,
    URL_SECONDS,
    isViewable({ mimeType: file.mime_type }) ? undefined : file.name,
  );
  if (!url) return notFound();

  const response = NextResponse.redirect(url);
  // Al volver a la página, las imágenes no se descargan de nuevo.
  response.headers.set(
    "Cache-Control",
    `private, max-age=${URL_SECONDS / 2}`,
  );
  return response;
}

function notFound() {
  return new NextResponse("El archivo no existe o no puedes verlo.", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
}
