import { Suspense } from "react";
import { Notices } from "@/components/notices";
import {
  Navigation,
  NavigationFallback,
} from "@/features/navigation/components/navigation";
import { CONTENT_ID } from "@/lib/content-id";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh">
      <a
        href={`#${CONTENT_ID}`}
        className="fixed top-3 left-3 z-50 -translate-y-20 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:translate-y-0"
      >
        Ir al contenido
      </a>
      <Suspense fallback={<NavigationFallback />}>
        <Navigation />
      </Suspense>
      <main
        id={CONTENT_ID}
        tabIndex={-1}
        className="min-w-0 flex-1 outline-none"
      >
        {children}
      </main>
      <Notices />
    </div>
  );
}
