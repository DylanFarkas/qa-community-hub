"use client";

import { ErrorMessage } from "@/components/error-message";

export default function RootError({ retry }: { retry: () => void }) {
  return (
    <main className="px-4">
      <ErrorMessage retry={retry} />
    </main>
  );
}
