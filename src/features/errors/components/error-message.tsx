import Link from "next/link";
import { PageMessage } from "@/features/errors/components/page-message";
import { Button, buttonVariants } from "@/components/ui/button";
import { HOME_PATH } from "@/features/auth/paths";
import { cn } from "@/lib/utils";

export function ErrorMessage({ retry }: { retry: () => void }) {
  return (
    <PageMessage
      drawing="broken"
      title="Algo salió mal"
      description="No pudimos cargar esta página. Inténtalo de nuevo en un momento"
    >
      <Button size="lg" className="px-3.5" onClick={() => retry()}>
        Reintentar
      </Button>
      <Link
        href={HOME_PATH}
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "px-3.5",
        )}
      >
        Ir al inicio
      </Link>
    </PageMessage>
  );
}
