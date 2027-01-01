import { SearchIcon } from "lucide-react";
import Link from "next/link";
import { PageMessage } from "@/features/errors/components/page-message";
import { buttonVariants } from "@/components/ui/button";
import { HOME_PATH } from "@/features/auth/paths";
import { POST_SEARCH_ID } from "@/features/posts/search-field";
import { cn } from "@/lib/utils";

export function NotFoundMessage() {
  return (
    <PageMessage
      drawing="not-found"
      title="No encontramos esta página"
      description="Puede que el enlace esté mal o que el contenido ya no exista"
    >
      <Link
        href={HOME_PATH}
        className={cn(buttonVariants({ size: "lg" }), "px-3.5")}
      >
        Ir al inicio
      </Link>
      <Link
        href={`${HOME_PATH}#${POST_SEARCH_ID}`}
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "px-3.5",
        )}
      >
        <SearchIcon aria-hidden className="text-muted-foreground" />
        Buscar
      </Link>
    </PageMessage>
  );
}
