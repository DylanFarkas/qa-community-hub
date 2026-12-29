import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Calidosos QA Hub",
    template: "%s · Calidosos QA Hub",
  },
  description: "Preguntar, compartir, responder y aprender.",
  // La plataforma es privada: los buscadores no deben indexarla.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
