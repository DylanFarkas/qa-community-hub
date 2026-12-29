import type { NextRequest } from "next/server";
import {
  fileNotFound,
  redirectToFile,
} from "@/features/attachments/file-response";
import { isViewable } from "@/features/attachments/files";
import { parsePostId } from "@/features/posts/paths";
import { createClient } from "@/lib/supabase/server";

/** Abre un adjunto. Las reglas de acceso deciden si quien lo pide puede verlo. */
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/files/[id]">,
) {
  const id = parsePostId((await params).id);
  if (!id) return fileNotFound();

  const supabase = await createClient();
  const { data: file } = await supabase
    .from("attachments")
    .select("path, name, mime_type")
    .eq("id", id)
    .maybeSingle();
  if (!file) return fileNotFound();

  return redirectToFile(
    file.path,
    isViewable({ mimeType: file.mime_type }) ? undefined : file.name,
  );
}
