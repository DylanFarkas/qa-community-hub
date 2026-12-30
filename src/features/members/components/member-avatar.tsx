import type { CSSProperties } from "react";
import { avatarUrl } from "@/features/members/paths";
import { cn } from "@/lib/utils";

type MemberAvatarProps = {
  member: { fullName: string; avatarPath: string | null };
  /** Tamaño, con clases de Tailwind. */
  className?: string;
};

/** Fotografía, o iniciales si no tiene. Va siempre junto al nombre. */
export function MemberAvatar({
  member: { fullName, avatarPath },
  className = "size-8 text-xs",
}: MemberAvatarProps) {
  const shape = cn("shrink-0 rounded-full", className);

  if (!avatarPath) {
    return (
      <span
        aria-hidden
        style={{ "--hue": hue(fullName) } as CSSProperties}
        className={cn(
          "inline-flex items-center justify-center bg-[oklch(0.915_0.04_var(--hue))] font-medium text-[oklch(0.4_0.09_var(--hue))] select-none dark:bg-[oklch(0.37_0.05_var(--hue))] dark:text-[oklch(0.9_0.05_var(--hue))]",
          shape,
        )}
      >
        {initials(fullName)}
      </span>
    );
  }
  return (
    // next/image la pediría sin la sesión, y no podría verla.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarUrl(avatarPath)}
      alt=""
      className={cn("bg-muted object-cover", shape)}
    />
  );
}

/** Un tono propio de cada nombre, de 0 a 359; la luz y el contraste no cambian. */
function hue(fullName: string): number {
  let value = 0;
  for (const character of fullName) {
    value = (value * 31 + (character.codePointAt(0) ?? 0)) % 360;
  }
  return value;
}

/** "Ana María Pérez" -> "AM" */
function initials(fullName: string): string {
  return fullName
    .split(" ")
    .slice(0, 2)
    .map((word) => [...word][0]?.toLocaleUpperCase("es") ?? "")
    .join("");
}
