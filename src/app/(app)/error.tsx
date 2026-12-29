"use client";

import { ErrorMessage } from "@/components/error-message";

// El layout ya incluye <main> y el encabezado.
export default function AppError({ retry }: { retry: () => void }) {
  return <ErrorMessage retry={retry} />;
}
