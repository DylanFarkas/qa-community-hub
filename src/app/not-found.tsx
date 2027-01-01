import type { Metadata } from "next";
import { NotFoundMessage } from "@/features/errors/components/not-found-message";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <main>
      <NotFoundMessage />
    </main>
  );
}
