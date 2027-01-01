import { CircleCheckIcon, CircleDashedIcon } from "lucide-react";
import { PASSWORD_RULES } from "@/features/auth/schemas";
import { cn } from "@/lib/utils";

/** Lo que pide la contraseña; se va marcando mientras se escribe. */
export function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1 pl-5 text-[0.8125rem]/5 text-muted-foreground">
      {PASSWORD_RULES.map(({ label, isMet }) => {
        const met = isMet(password);
        const Icon = met ? CircleCheckIcon : CircleDashedIcon;
        return (
          <li
            key={label}
            className={cn("flex items-center gap-1.5", met && "text-status-solved")}
          >
            <Icon aria-hidden className="size-4 shrink-0" />
            {label}
            <span className="sr-only">{met ? ", listo." : ", falta."}</span>
          </li>
        );
      })}
    </ul>
  );
}
