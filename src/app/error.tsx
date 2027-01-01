"use client";

import { ErrorMessage } from "@/features/errors/components/error-message";

export default function RootError({ retry }: { retry: () => void }) {
  return (
    <main>
      <ErrorMessage retry={retry} />
    </main>
  );
}
