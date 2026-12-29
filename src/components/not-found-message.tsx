import Link from "next/link";
import { PageMessage } from "@/components/page-message";

export function NotFoundMessage() {
  return (
    <PageMessage
      title="No encontramos esta página"
      description="Puede que el enlace esté mal o que el contenido ya no exista."
    >
      <Link href="/" className="text-primary underline">
        Ir al inicio
      </Link>
    </PageMessage>
  );
}
