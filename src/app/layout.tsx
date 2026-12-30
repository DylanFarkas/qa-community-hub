import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { PREFERENCES_SCRIPT } from "@/lib/preferences";
import { KeepPreferences } from "@/lib/use-preference";
import { cn } from "@/lib/utils";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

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
    <html
      lang="es"
      className={cn("font-sans", geist.variable)}
      // El tema y el estado del menú se ponen antes de que React empiece.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_SCRIPT }} />
      </head>
      <body className="antialiased">
        <KeepPreferences />
        {children}
      </body>
    </html>
  );
}
