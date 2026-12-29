import type { NextRequest } from "next/server";
import {
  fileNotFound,
  redirectToFile,
} from "@/features/attachments/file-response";
import { STORAGE_PATH } from "@/features/attachments/files";

/** Fotografía de perfil. Al cambiarla, cambia también su dirección. */
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/avatars/[owner]/[file]">,
) {
  const { owner, file } = await params;
  const path = `${owner}/${file}`;
  return STORAGE_PATH.test(path) ? redirectToFile(path) : fileNotFound();
}
