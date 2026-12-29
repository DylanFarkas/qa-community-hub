import { PageMessage } from "@/components/page-message";
import { Button } from "@/components/ui/button";

export function ErrorMessage({ retry }: { retry: () => void }) {
  return (
    <PageMessage
      title="Algo salió mal"
      description="No pudimos cargar esta página. Inténtalo de nuevo en un momento."
    >
      <Button onClick={() => retry()}>Reintentar</Button>
    </PageMessage>
  );
}
