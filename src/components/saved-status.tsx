import { CheckIcon } from "lucide-react";

/** Confirma lo que se guardó. Existe siempre: así se anuncia cuando cambia. */
export function SavedStatus({ children }: { children: string }) {
  return (
    <p
      role="status"
      className="flex items-center gap-1.5 text-[13px]/5 text-status-solved empty:absolute"
    >
      {children && (
        <>
          <CheckIcon aria-hidden className="size-4 shrink-0" />
          {children}
        </>
      )}
    </p>
  );
}
