import { cn } from "@/lib/utils";

const MAX_SHOWN = 99;

type CountProps = {
  value: number;
  /** Qué se cuenta: "sin leer". */
  label: string;
  /** Lo que es para esa persona lleva color; lo del equipo, no. */
  isPersonal?: boolean;
};

/** Contador de una entrada del menú. Sin nada que contar, no aparece. */
export function Count({ value, label, isPersonal = false }: CountProps) {
  if (value === 0) return null;
  return (
    <span
      className={cn(
        "shrink-0 tabular-nums",
        "rail:absolute in-data-[slot=dock-link]:absolute in-data-[slot=dock-link]:top-1 in-data-[slot=dock-link]:left-[calc(50%+6px)] in-data-[slot=dock-link]:h-4 in-data-[slot=dock-link]:min-w-4 in-data-[slot=dock-link]:px-1 in-data-[slot=dock-link]:text-[0.6875rem] in-data-[slot=dock-link]:ring-2 in-data-[slot=dock-link]:ring-sidebar",
        isPersonal
          ? "inline-grid h-5 min-w-5 place-items-center rounded-full bg-brand-fill px-1.5 text-xs font-medium text-white rail:top-0.5 rail:left-[22px] rail:h-4 rail:min-w-4 rail:px-1 rail:text-[0.6875rem] rail:ring-2 rail:ring-sidebar"
          : "text-[0.8125rem] font-normal text-sidebar-muted rail:top-[7px] rail:left-7 rail:size-1.5 rail:overflow-hidden rail:rounded-full rail:bg-sidebar-muted rail:text-[0px] in-data-[slot=dock-link]:inline-grid in-data-[slot=dock-link]:place-items-center in-data-[slot=dock-link]:rounded-full in-data-[slot=dock-link]:bg-sidebar-accent in-data-[slot=dock-link]:text-sidebar-foreground",
      )}
    >
      {value > MAX_SHOWN ? `${MAX_SHOWN}+` : value}
      <span className="sr-only"> {label}</span>
    </span>
  );
}
