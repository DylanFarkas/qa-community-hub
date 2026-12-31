import { CheckIcon } from "lucide-react";
import type { Ref } from "react";

/** Confirma lo que se guardó. Existe siempre: así se anuncia cuando cambia. */
export function SavedStatus({
  children,
  ref,
}: {
  children: string;
  /** Para darle el foco, si lo que lo tenía desapareció. */
  ref?: Ref<HTMLParagraphElement>;
}) {
  return (
    <p
      ref={ref}
      role="status"
      tabIndex={-1}
      className="flex items-center gap-1.5 text-[13px]/5 text-status-solved outline-none empty:absolute"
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
